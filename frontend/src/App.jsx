import { useCallback, useEffect, useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import LightCordToggle from "./components/LightCordToggle";
import NycNightBackdrop from "./components/NycNightBackdrop";
import ReceiptBanner from "./components/ReceiptBanner";
import SideMenu from "./components/SideMenu";
import BudgetsGoalsPage from "./pages/BudgetsGoalsPage";
import CategorizePayPage from "./pages/CategorizePayPage";
import DashboardPage from "./pages/DashboardPage";
import HomePage from "./pages/HomePage";
import ProfileSettingsPage from "./pages/ProfileSettingsPage";
import { formatINR } from "./utils/format";
import { triggerHaptic } from "./utils/motion";

export default function App() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("theme");
    if (saved) return saved === "dark";
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
  });

  const [dashboard, setDashboard] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [latestReceipt, setLatestReceipt] = useState(null);
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState("");
  const [activePage, setActivePage] = useState("home");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("theme", dark ? "dark" : "light");
  }, [dark]);

  const fetchDashboard = useCallback(async () => {
    const res = await fetch("/api/dashboard");
    if (res.ok) setDashboard(await res.json());
  }, []);

  const fetchExpenses = useCallback(async () => {
    const params = new URLSearchParams();
    if (categoryFilter && categoryFilter !== "All") params.set("category", categoryFilter);
    if (searchQuery.trim()) params.set("search", searchQuery.trim());
    if (monthFilter) params.set("month", monthFilter);

    const qs = params.toString();
    const res = await fetch(`/api/expenses${qs ? `?${qs}` : ""}`);
    if (res.ok) {
      const data = await res.json();
      setExpenses(data.expenses || []);
    }
  }, [categoryFilter, searchQuery, monthFilter]);

  useEffect(() => {
    fetch("/api/seed", { method: "POST" }).finally(() => {
      fetchDashboard();
    });
  }, [fetchDashboard]);

  useEffect(() => {
    const timer = setTimeout(fetchExpenses, 150);
    return () => clearTimeout(timer);
  }, [fetchExpenses]);

  function handleExpenseAdded(result) {
    setLatestReceipt(result.expense);
    triggerHaptic([10, 30, 10]);
    fetchDashboard();
    fetchExpenses();
  }

  async function handleCorrectCategory(expenseId, newCategory) {
    const res = await fetch(`/api/expenses/${expenseId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ category: newCategory }),
    });
    if (!res.ok) return;
    fetchDashboard();
    fetchExpenses();
  }

  async function handleSaveBudget(e) {
    e.preventDefault();
    const val = Number(budgetInput);
    if (!(val > 0)) return;
    const res = await fetch("/api/budget", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ total_budget: val }),
    });
    if (res.ok) {
      setEditingBudget(false);
      fetchDashboard();
    }
  }

  const totalSpend = dashboard?.total_spend ?? 0;
  const budgetTotal = dashboard?.monthly_budget_total ?? 0;
  const remainingBudget = dashboard?.monthly_budget_remaining ?? 0;
  const topCategory = dashboard?.top_category ?? { category: "—", amount: 0 };

  return (
    <div className="min-h-screen bg-[#EEF2F6] dark:bg-[#0B0F19] text-slate-900 dark:text-slate-100 transition-colors">
      <NycNightBackdrop />
      <ReceiptBanner receipt={latestReceipt} onDismiss={() => setLatestReceipt(null)} />

      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pb-12">
        {/* Top Navbar */}
        <header className="flex items-start justify-between border-b border-slate-200/80 dark:border-slate-800/80 pb-4 mb-6">
          <div className="pt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/paise-pilot-logo.jpeg"
                alt="PaisePilot logo"
                className="w-9 h-9 rounded-xl object-cover opacity-80"
              />
              <div>
                <h1 className="text-lg sm:text-xl font-bold tracking-tight leading-none">
                  PaisePilot
                </h1>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  AI Expense Categorizer · INR
                </p>
              </div>
            </div>

            {editingBudget ? (
              <form
                onSubmit={handleSaveBudget}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-indigo-400 dark:border-indigo-500 bg-[#F8FAFC] dark:bg-[#111827] text-xs"
              >
                <span className="text-slate-500 dark:text-slate-400">₹</span>
                <input
                  type="number"
                  min="1"
                  step="1"
                  autoFocus
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditingBudget(false);
                  }}
                  aria-label="Monthly budget in INR"
                  className="w-24 bg-transparent font-mono font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Save budget"
                  className="text-emerald-600 dark:text-emerald-400 hover:opacity-80 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setEditingBudget(false)}
                  aria-label="Cancel budget edit"
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setBudgetInput(String(budgetTotal || ""));
                  setEditingBudget(true);
                }}
                title="Click to edit monthly budget"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#111827] hover:border-indigo-400 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                Monthly Budget: <strong className="font-mono">{formatINR(budgetTotal)}</strong>
                <Pencil className="w-3 h-3 text-slate-400" />
              </button>
            )}
          </div>

          <LightCordToggle dark={dark} onToggle={() => setDark((d) => !d)} />
        </header>

        <div className="flex flex-col md:flex-row gap-6 items-start">
          <SideMenu activePage={activePage} onSelect={setActivePage} />

          <main className="flex-1 min-w-0 w-full">
            {activePage === "home" && (
              <HomePage activePage={activePage} onNavigate={setActivePage} />
            )}

            {activePage === "dashboard" && (
              <DashboardPage
                dashboard={dashboard}
                expenses={expenses}
                totalSpend={totalSpend}
                budgetTotal={budgetTotal}
                remainingBudget={remainingBudget}
                topCategory={topCategory}
                categoryFilter={categoryFilter}
                onCategoryFilter={setCategoryFilter}
                searchQuery={searchQuery}
                onSearchQuery={setSearchQuery}
                monthFilter={monthFilter}
                onMonthFilter={setMonthFilter}
                onCorrectCategory={handleCorrectCategory}
              />
            )}

            {activePage === "categorize" && (
              <CategorizePayPage onExpenseAdded={handleExpenseAdded} />
            )}

            {activePage === "budgets" && (
              <BudgetsGoalsPage
                dashboard={dashboard}
                expenses={expenses}
                totalSpend={totalSpend}
                budgetTotal={budgetTotal}
                remainingBudget={remainingBudget}
                editingBudget={editingBudget}
                budgetInput={budgetInput}
                onStartEditBudget={() => {
                  setBudgetInput(String(budgetTotal || ""));
                  setEditingBudget(true);
                }}
                onBudgetInputChange={setBudgetInput}
                onCancelEditBudget={() => setEditingBudget(false)}
                onSaveBudget={handleSaveBudget}
              />
            )}

            {activePage === "profile" && (
              <ProfileSettingsPage onAccountDeleted={() => setActivePage("home")} />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
