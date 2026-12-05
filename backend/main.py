from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import sqlite3
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import httpx
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent.parent
load_dotenv(ROOT_DIR / ".env")
load_dotenv(Path(__file__).resolve().parent / ".env")

DB_PATH = Path(os.getenv("DATABASE_PATH", str(Path(__file__).resolve().parent / "expenses.db")))
CATEGORIES = ("Food", "Transit", "Subscriptions", "Bills", "Shopping", "Savings", "Other")
CategoryType = Literal["Food", "Transit", "Subscriptions", "Bills", "Shopping", "Savings", "Other"]

KEYWORD_RULES: dict[str, tuple[str, ...]] = {
    "Food": (
        "swiggy", "zomato", "blinkit", "zepto", "instamart", "bigbasket", "starbucks",
        "blue tokai", "third wave", "chai", "cafe", "coffee", "restaurant", "bakery",
        "pizza", "biryani", "kfc", "mcdonald", "dominos", "grocery", "dining", "lunch",
        "dinner", "breakfast", "snack", "haldiram", "saravana", "eatclub",
    ),
    "Transit": (
        "uber", "ola", "rapido", "metro", "dmrc", "namma metro", "irctc", "indigo",
        "air india", "vistara", "petrol", "diesel", "fuel", "hpcl", "iocl", "bpcl",
        "shell", "fastag", "parking", "toll", "auto", "cab", "bus", "train", "flight",
        "redbus", "makemytrip",
    ),
    "Subscriptions": (
        "netflix", "spotify", "prime", "hotstar", "jiohotstar", "youtube", "icloud",
        "google one", "chatgpt", "openai", "claude", "gym", "cult", "adobe", "notion",
        "membership", "subscription", "audible", "sonyliv", "zee5",
    ),
    "Bills": (
        "airtel", "jio", "vodafone", "vi ", "bescom", "electricity", "water", "gas",
        "broadband", "fibernet", "tata power", "rent", "maintenance", "wifi", "recharge",
        "postpaid", "bill", "insurance", "lic", "emi", "credit card", "utility",
    ),
    "Shopping": (
        "amazon", "flipkart", "myntra", "ajio", "nykaa", "meesho", "decathlon", "ikea",
        "croma", "reliance digital", "zara", "h&m", "uniqlo", "mall", "clothes",
        "shoes", "electronics", "westside", "lifestyle", "tata cliq",
    ),
    "Savings": (
        "zerodha", "groww", "kite", "sip", "mutual fund", "ppf", "nps", "fd", "rd",
        "savings", "coin", "upstox", "kuvera", "emergency fund", "gold", "nifty",
        "etf", "liquid fund", "indmoney",
    ),
}

DEFAULT_BUDGETS: list[tuple[str, float, str]] = [
    ("Food", 10000.0, "budget"),
    ("Transit", 4500.0, "budget"),
    ("Subscriptions", 2500.0, "budget"),
    ("Bills", 9000.0, "budget"),
    ("Shopping", 7000.0, "budget"),
    ("Other", 3000.0, "budget"),
    ("Emergency Fund", 25000.0, "savings_goal"),
]


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_conn() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS expenses (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                amount REAL NOT NULL,
                merchant TEXT NOT NULL,
                note TEXT NOT NULL DEFAULT '',
                category TEXT NOT NULL,
                confidence REAL NOT NULL DEFAULT 0.0,
                is_manual_override INTEGER NOT NULL DEFAULT 0,
                is_auto_learned INTEGER NOT NULL DEFAULT 0,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS budgets_goals (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                category_or_goal TEXT NOT NULL UNIQUE,
                target_amount REAL NOT NULL,
                current_amount REAL NOT NULL DEFAULT 0,
                type TEXT NOT NULL CHECK(type IN ('budget', 'savings_goal'))
            );
            CREATE TABLE IF NOT EXISTS merchant_rules (
                merchant_key TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                updated_at TEXT NOT NULL
            );
            """
        )
        for name, target, kind in DEFAULT_BUDGETS:
            conn.execute(
                """
                INSERT OR IGNORE INTO budgets_goals (category_or_goal, target_amount, current_amount, type)
                VALUES (?, ?, 0, ?)
                """,
                (name, target, kind),
            )


def normalize_merchant(merchant: str) -> str:
    return " ".join(merchant.strip().lower().split())


def current_month_str() -> str:
    return datetime.now().strftime("%Y-%m")


def recompute_budgets_goals(conn: sqlite3.Connection, month: Optional[str] = None) -> None:
    month_prefix = month or current_month_str()
    rows = conn.execute(
        """
        SELECT category, COALESCE(SUM(amount), 0) AS total
        FROM expenses
        WHERE substr(created_at, 1, 7) = ?
        GROUP BY category
        """,
        (month_prefix,),
    ).fetchall()
    monthly_by_cat = {r["category"]: float(r["total"]) for r in rows}

    total_savings = float(
        conn.execute(
            "SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE category = 'Savings'"
        ).fetchone()["total"]
    )

    goals = conn.execute("SELECT id, category_or_goal, type FROM budgets_goals").fetchall()
    for g in goals:
        val = total_savings if g["type"] == "savings_goal" else monthly_by_cat.get(g["category_or_goal"], 0.0)
        conn.execute("UPDATE budgets_goals SET current_amount = ? WHERE id = ?", (round(val, 2), g["id"]))


def compute_streak_days(conn: sqlite3.Connection) -> int:
    rows = conn.execute("SELECT DISTINCT substr(created_at, 1, 10) AS day FROM expenses").fetchall()
    days = {r["day"] for r in rows if r["day"]}
    if not days:
        return 0
    today = datetime.now().date()
    cursor = today if today.isoformat() in days else today - timedelta(days=1)
    streak = 0
    while cursor.isoformat() in days:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def keyword_categorize(merchant: str, note: str, amount: float) -> dict:
    text = f" {merchant.lower()} {note.lower()} "
    best_cat = "Other"
    best_hits = 0
    matched_kw = ""
    for cat, keywords in KEYWORD_RULES.items():
        hits = [kw for kw in keywords if kw in text]
        if len(hits) > best_hits:
            best_hits = len(hits)
            best_cat = cat
            matched_kw = hits[0]

    if best_hits > 0:
        confidence = min(0.96, 0.78 + 0.08 * best_hits)
        return {
            "category": best_cat,
            "confidence": round(confidence, 2),
            "reasoning": f"Matched keyword '{matched_kw}'",
            "auto_learned": False,
        }

    if amount >= 5000:
        return {
            "category": "Shopping",
            "confidence": 0.45,
            "reasoning": "High-value unmapped merchant fallback",
            "auto_learned": False,
        }
    return {
        "category": "Other",
        "confidence": 0.4,
        "reasoning": "No keyword match; defaulted to Other",
        "auto_learned": False,
    }


async def ai_categorize(merchant: str, amount: float, note: str) -> dict:
    api_key = os.getenv("OPENAI_API_KEY", "").strip()
    base_url = os.getenv("OPENAI_BASE_URL", "https://api.openai.com/v1").strip()
    model = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()

    is_custom_local = bool(os.getenv("OPENAI_BASE_URL")) and base_url != "https://api.openai.com/v1"
    if not api_key and not is_custom_local:
        return keyword_categorize(merchant, note, amount)

    prompt = (
        "Categorize this Indian (INR) personal expense into exactly one of: "
        f"{', '.join(CATEGORIES)}. "
        f"Merchant: {merchant!r}, Amount: INR {amount}, Note: {note!r}. "
        'Return strict JSON: {"category": "...", "confidence": 0.0-1.0, "reasoning": "short reason"}.'
    )
    headers = {"Authorization": f"Bearer {api_key or 'local'}", "Content-Type": "application/json"}
    payload = {
        "model": model,
        "temperature": 0.1,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You are a precise personal finance categorizer. Output JSON only."},
            {"role": "user", "content": prompt},
        ],
    }

    try:
        async with httpx.AsyncClient(timeout=6.0) as client:
            resp = await client.post(f"{base_url.rstrip('/')}/chat/completions", headers=headers, json=payload)
            resp.raise_for_status()
            content = resp.json()["choices"][0]["message"]["content"]
            parsed = json.loads(content)
            category = parsed.get("category", "Other")
            if category not in CATEGORIES:
                category = "Other"
            confidence = max(0.0, min(1.0, float(parsed.get("confidence", 0.85))))
            reasoning = str(parsed.get("reasoning", "AI categorization"))[:120]
            return {
                "category": category,
                "confidence": round(confidence, 2),
                "reasoning": reasoning,
                "auto_learned": False,
            }
    except Exception:
        return keyword_categorize(merchant, note, amount)


def seed_database(conn: sqlite3.Connection) -> bool:
    existing = conn.execute("SELECT COUNT(*) AS c FROM expenses").fetchone()["c"]
    if existing > 0:
        return False

    now = datetime.now()
    sample_rows = [
        (6, 420.0, "Blue Tokai Coffee", "Iced pour over & croissant", "Food", 0.94, 0, 0),
        (5, 1890.0, "Blinkit", "Weekly groceries & veggies", "Food", 0.92, 0, 0),
        (5, 245.0, "Namma Metro", "Metro smart card top-up", "Transit", 0.95, 0, 0),
        (4, 649.0, "Netflix India", "Monthly 4K plan", "Subscriptions", 0.97, 0, 0),
        (4, 1499.0, "JioFiber", "Monthly broadband bill", "Bills", 0.93, 0, 0),
        (3, 8500.0, "Zerodha Coin", "Nifty 50 index SIP", "Savings", 0.96, 0, 0),
        (3, 560.0, "Swiggy", "Dinner bowl", "Food", 0.94, 0, 0),
        (2, 340.0, "Uber India", "Airport drop cab", "Transit", 0.91, 0, 0),
        (2, 2399.0, "Myntra", "Running t-shirts", "Shopping", 0.89, 0, 0),
        (1, 2850.0, "BESCOM", "Monthly electricity bill", "Bills", 0.95, 0, 0),
        (1, 10000.0, "Groww", "Emergency liquid fund deposit", "Savings", 0.96, 0, 0),
        (1, 780.0, "Zomato", "Team lunch biryani", "Food", 0.94, 0, 0),
    ]
    for days_ago, amount, merchant, note, category, conf, manual, learned in sample_rows:
        ts = (now - timedelta(days=days_ago)).replace(hour=13, minute=15, second=0, microsecond=0).isoformat()
        conn.execute(
            """
            INSERT INTO expenses (amount, merchant, note, category, confidence, is_manual_override, is_auto_learned, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (amount, merchant, note, category, conf, manual, learned, ts),
        )
    recompute_budgets_goals(conn)
    return True


def serialize_expense(row: sqlite3.Row) -> dict:
    return {
        "id": row["id"],
        "amount": float(row["amount"]),
        "merchant": row["merchant"],
        "note": row["note"],
        "category": row["category"],
        "confidence": float(row["confidence"]),
        "is_manual_override": bool(row["is_manual_override"]),
        "is_auto_learned": bool(row["is_auto_learned"]),
        "created_at": row["created_at"],
    }


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    with get_conn() as conn:
        seed_database(conn)
    yield


app = FastAPI(title="RupeeAI Expense Categorizer", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class CategorizeRequest(BaseModel):
    merchant: str = Field(..., min_length=1, max_length=120)
    amount: float = Field(..., gt=0)
    note: str = Field(default="", max_length=240)


class ExpenseCreate(BaseModel):
    amount: float = Field(..., gt=0)
    merchant: str = Field(..., min_length=1, max_length=120)
    note: str = Field(default="", max_length=240)
    category: Optional[CategoryType] = None
    confidence: Optional[float] = Field(default=None, ge=0.0, le=1.0)
    is_manual_override: bool = False
    is_auto_learned: bool = False


class ExpensePatch(BaseModel):
    category: CategoryType


class BudgetUpdate(BaseModel):
    total_budget: float = Field(..., gt=0)


@app.post("/api/expenses/categorize")
async def categorize_expense(payload: CategorizeRequest):
    key = normalize_merchant(payload.merchant)
    with get_conn() as conn:
        learned = conn.execute(
            "SELECT category FROM merchant_rules WHERE merchant_key = ?", (key,)
        ).fetchone()
    if learned:
        return {
            "category": learned["category"],
            "confidence": 1.0,
            "reasoning": "Auto-learned from your previous manual override",
            "auto_learned": True,
        }
    return await ai_categorize(payload.merchant, payload.amount, payload.note)


@app.post("/api/expenses")
async def create_expense(payload: ExpenseCreate):
    key = normalize_merchant(payload.merchant)
    with get_conn() as conn:
        learned = conn.execute(
            "SELECT category FROM merchant_rules WHERE merchant_key = ?", (key,)
        ).fetchone()

    category = payload.category
    confidence = payload.confidence
    is_auto_learned = payload.is_auto_learned

    if category is None:
        if learned:
            category = learned["category"]
            confidence = 1.0
            is_auto_learned = True
        else:
            pred = await ai_categorize(payload.merchant, payload.amount, payload.note)
            category = pred["category"]
            confidence = pred["confidence"]
            is_auto_learned = pred["auto_learned"]
    elif confidence is None:
        confidence = 1.0 if payload.is_manual_override else 0.85

    created_at = datetime.now(timezone.utc).astimezone().replace(tzinfo=None).isoformat(timespec="seconds")

    with get_conn() as conn:
        prev_goal = conn.execute(
            "SELECT current_amount, target_amount FROM budgets_goals WHERE type = 'savings_goal' LIMIT 1"
        ).fetchone()
        prev_goal_pct = (prev_goal["current_amount"] / prev_goal["target_amount"] * 100) if prev_goal and prev_goal["target_amount"] else 0.0
        prev_streak = compute_streak_days(conn)

        cur = conn.execute(
            """
            INSERT INTO expenses (amount, merchant, note, category, confidence, is_manual_override, is_auto_learned, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                round(payload.amount, 2),
                payload.merchant.strip(),
                payload.note.strip(),
                category,
                round(float(confidence), 2),
                int(payload.is_manual_override),
                int(is_auto_learned),
                created_at,
            ),
        )
        if payload.is_manual_override:
            conn.execute(
                """
                INSERT INTO merchant_rules (merchant_key, category, updated_at)
                VALUES (?, ?, ?)
                ON CONFLICT(merchant_key) DO UPDATE SET category = excluded.category, updated_at = excluded.updated_at
                """,
                (key, category, created_at),
            )
        recompute_budgets_goals(conn)

        saved = conn.execute("SELECT * FROM expenses WHERE id = ?", (cur.lastrowid,)).fetchone()
        new_goal = conn.execute(
            "SELECT current_amount, target_amount FROM budgets_goals WHERE type = 'savings_goal' LIMIT 1"
        ).fetchone()
        new_goal_pct = (new_goal["current_amount"] / new_goal["target_amount"] * 100) if new_goal and new_goal["target_amount"] else 0.0
        new_streak = compute_streak_days(conn)

    goal_reached = new_goal_pct >= 100.0 and prev_goal_pct < 100.0
    streak_reached = new_streak >= 7 and prev_streak < 7
    return {
        "expense": serialize_expense(saved),
        "milestone": {
            "savings_added": category == "Savings",
            "goal_reached": goal_reached,
            "streak_days": new_streak,
            "streak_reached": streak_reached,
            "sticker_unlocked": new_goal_pct >= 100.0 or new_streak >= 7,
            "trigger_sticker": goal_reached or streak_reached,
        },
    }


@app.get("/api/expenses")
def list_expenses(
    category: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    month: Optional[str] = Query(default=None),
):
    clauses = []
    params: list = []
    if category and category != "All":
        clauses.append("category = ?")
        params.append(category)
    if search and search.strip():
        q = f"%{search.strip().lower()}%"
        clauses.append("(LOWER(merchant) LIKE ? OR LOWER(note) LIKE ?)")
        params.extend([q, q])
    if month and month.strip():
        clauses.append("substr(created_at, 1, 7) = ?")
        params.append(month.strip())

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    with get_conn() as conn:
        rows = conn.execute(
            f"SELECT * FROM expenses {where_sql} ORDER BY created_at DESC, id DESC", params
        ).fetchall()
    return {"expenses": [serialize_expense(r) for r in rows]}


@app.patch("/api/expenses/{expense_id}")
def patch_expense(expense_id: int, payload: ExpensePatch):
    now_iso = datetime.now().isoformat(timespec="seconds")
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Expense not found")

        conn.execute(
            "UPDATE expenses SET category = ?, confidence = 1.0, is_manual_override = 1, is_auto_learned = 0 WHERE id = ?",
            (payload.category, expense_id),
        )
        conn.execute(
            """
            INSERT INTO merchant_rules (merchant_key, category, updated_at)
            VALUES (?, ?, ?)
            ON CONFLICT(merchant_key) DO UPDATE SET category = excluded.category, updated_at = excluded.updated_at
            """,
            (normalize_merchant(row["merchant"]), payload.category, now_iso),
        )
        recompute_budgets_goals(conn)
        updated = conn.execute("SELECT * FROM expenses WHERE id = ?", (expense_id,)).fetchone()
    return {"expense": serialize_expense(updated)}


@app.get("/api/dashboard")
def get_dashboard(month: Optional[str] = Query(default=None)):
    month_prefix = month or current_month_str()
    with get_conn() as conn:
        recompute_budgets_goals(conn, month_prefix)
        cat_rows = conn.execute(
            """
            SELECT category, COALESCE(SUM(amount), 0) AS total
            FROM expenses
            WHERE substr(created_at, 1, 7) = ?
            GROUP BY category
            """,
            (month_prefix,),
        ).fetchall()
        budgets_rows = conn.execute("SELECT * FROM budgets_goals ORDER BY id ASC").fetchall()

        today = datetime.now().date()
        start_day = (today - timedelta(days=6)).isoformat()
        trend_rows = conn.execute(
            """
            SELECT substr(created_at, 1, 10) AS day, COALESCE(SUM(amount), 0) AS total
            FROM expenses
            WHERE substr(created_at, 1, 10) >= ? AND category != 'Savings'
            GROUP BY day
            """,
            (start_day,),
        ).fetchall()
        learned_count = conn.execute("SELECT COUNT(*) AS c FROM merchant_rules").fetchone()["c"]
        streak_days = compute_streak_days(conn)

    spend_by_cat = {r["category"]: float(r["total"]) for r in cat_rows if r["category"] != "Savings"}
    total_spend = round(sum(spend_by_cat.values()), 2)

    budgets = [dict(r) for r in budgets_rows if r["type"] == "budget"]
    savings_goal_row = next((dict(r) for r in budgets_rows if r["type"] == "savings_goal"), None)

    monthly_budget_total = round(sum(b["target_amount"] for b in budgets), 2)
    monthly_budget_remaining = round(monthly_budget_total - total_spend, 2)

    budget_map = {b["category_or_goal"]: b["target_amount"] for b in budgets}
    breakdown = []
    for cat in CATEGORIES:
        if cat == "Savings":
            continue
        amt = round(spend_by_cat.get(cat, 0.0), 2)
        pct = round((amt / total_spend * 100), 1) if total_spend > 0 else 0.0
        target = float(budget_map.get(cat, 0.0))
        budget_pct = round((amt / target * 100), 1) if target > 0 else 0.0
        breakdown.append(
            {
                "category": cat,
                "amount": amt,
                "percentage": pct,
                "budget_target": target,
                "budget_pct": budget_pct,
            }
        )
    breakdown.sort(key=lambda x: x["amount"], reverse=True)

    top_category = (
        {"category": breakdown[0]["category"], "amount": breakdown[0]["amount"]}
        if breakdown and breakdown[0]["amount"] > 0
        else {"category": "None", "amount": 0.0}
    )

    trend_map = {r["day"]: float(r["total"]) for r in trend_rows}
    daily_trend = []
    for offset in range(6, -1, -1):
        d = today - timedelta(days=offset)
        iso = d.isoformat()
        daily_trend.append(
            {
                "date": iso,
                "label": d.strftime("%a"),
                "amount": round(trend_map.get(iso, 0.0), 2),
            }
        )

    savings_goal = None
    if savings_goal_row:
        target = float(savings_goal_row["target_amount"])
        current = float(savings_goal_row["current_amount"])
        savings_goal = {
            "category_or_goal": savings_goal_row["category_or_goal"],
            "target_amount": target,
            "current_amount": current,
            "progress_pct": round((current / target * 100), 1) if target > 0 else 0.0,
        }

    goal_pct = savings_goal["progress_pct"] if savings_goal else 0.0
    return {
        "month": month_prefix,
        "total_spend": total_spend,
        "monthly_budget_total": monthly_budget_total,
        "monthly_budget_remaining": monthly_budget_remaining,
        "top_category": top_category,
        "category_breakdown": breakdown,
        "savings_goal": savings_goal,
        "daily_trend": daily_trend,
        "streak_days": streak_days,
        "milestone_unlocked": goal_pct >= 100.0 or streak_days >= 7,
        "learned_rules_count": learned_count,
    }


@app.patch("/api/budget")
def update_monthly_budget(payload: BudgetUpdate):
    new_total = round(payload.total_budget, 2)
    with get_conn() as conn:
        rows = conn.execute("SELECT id, target_amount FROM budgets_goals WHERE type = 'budget'").fetchall()
        if not rows:
            raise HTTPException(status_code=404, detail="No budget categories found")
        old_total = sum(float(r["target_amount"]) for r in rows)
        for i, r in enumerate(rows):
            if i == len(rows) - 1:
                # Avoid rounding drift on the last category
                assigned_so_far = sum(
                    round((float(x["target_amount"]) / old_total * new_total) if old_total > 0 else (new_total / len(rows)), 2)
                    for x in rows[:-1]
                )
                scaled = round(max(0.0, new_total - assigned_so_far), 2)
            elif old_total > 0:
                scaled = round(float(r["target_amount"]) / old_total * new_total, 2)
            else:
                scaled = round(new_total / len(rows), 2)
            conn.execute("UPDATE budgets_goals SET target_amount = ? WHERE id = ?", (scaled, r["id"]))
    return {"monthly_budget_total": new_total}


@app.post("/api/seed")
def seed_endpoint():
    init_db()
    with get_conn() as conn:
        seeded = seed_database(conn)
    return {"seeded": seeded, "message": "Seeded sample INR expenses" if seeded else "Database already populated"}
