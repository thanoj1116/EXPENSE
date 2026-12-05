import { useMemo, useState } from "react";
import { CalendarDays } from "lucide-react";
import { formatINR } from "../utils/format";
import { triggerHaptic, useMotionPrefs } from "../utils/motion";

const WEEKS = 16;
const DAY_LABELS = ["", "Mon", "", "Wed", "", "Fri", ""];

function toDateKey(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getCellStyle(spent, dailyLimit, isFuture) {
  if (isFuture) return "bg-transparent border border-dashed border-slate-200/60 dark:border-slate-800/60";
  if (!(spent > 0)) return "bg-slate-200/70 dark:bg-slate-800/80";
  const pct = (spent / dailyLimit) * 100;
  if (pct <= 40) return "bg-[#86EFAC] dark:bg-[#4ADE80]/85";
  if (pct <= 75) return "bg-[#34D399] dark:bg-[#10B981]";
  if (pct <= 100) return "bg-[#F59E0B]";
  return "bg-[#EF4444] dark:bg-[#DC2626]";
}

export default function DailyBudgetHeatmap({ expenses = [], monthlyBudget = 0 }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [selectedDay, setSelectedDay] = useState(null);

  const effectiveMonthly = Number(monthlyBudget) > 0 ? Number(monthlyBudget) : 25000;
  const dailyLimit = effectiveMonthly / 30;

  const { columns, monthHeaders } = useMemo(() => {
    const totals = new Map();
    for (const exp of expenses) {
      if (!exp?.created_at) continue;
      const dt = new Date(exp.created_at);
      if (Number.isNaN(dt.getTime())) continue;
      const key = toDateKey(dt);
      totals.set(key, (totals.get(key) || 0) + (Number(exp.amount) || 0));
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const endOfWeek = new Date(today);
    endOfWeek.setDate(today.getDate() + (6 - today.getDay()));

    const startDate = new Date(endOfWeek);
    startDate.setDate(endOfWeek.getDate() - (WEEKS * 7 - 1));

    const cols = [];
    const months = [];
    let lastMonth = -1;

    for (let w = 0; w < WEEKS; w++) {
      const week = [];
      let label = "";
      for (let d = 0; d < 7; d++) {
        const cur = new Date(startDate);
        cur.setDate(startDate.getDate() + w * 7 + d);
        const key = toDateKey(cur);
        const isFuture = cur > today;
        if (d === 0 && cur.getMonth() !== lastMonth) {
          label = cur.toLocaleDateString("en-IN", { month: "short" });
          lastMonth = cur.getMonth();
        }
        week.push({
          key,
          date: cur,
          spent: totals.get(key) || 0,
          isFuture,
        });
      }
      cols.push(week);
      months.push(label);
    }

    return { columns: cols, monthHeaders: months };
  }, [expenses]);

  const overBy = selectedDay ? Math.max(0, selectedDay.spent - dailyLimit) : 0;

  return (
    <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-indigo-500" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daily Budget Heatmap
          </h3>
        </div>
        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
          Daily target: {formatINR(dailyLimit)}
        </span>
      </div>

      {/* Tooltip / Selected Day Detail Bar */}
      <div className="mb-3 min-h-[28px] rounded-xl border border-slate-200/80 dark:border-slate-800/80 bg-white/70 dark:bg-[#0B0F19]/70 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        {selectedDay ? (
          <>
            <span className="font-medium text-slate-700 dark:text-slate-200">
              {selectedDay.date.toLocaleDateString("en-IN", {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </span>
            <div className="flex items-center gap-2 font-mono">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {formatINR(selectedDay.spent)}
              </span>
              <span className="text-slate-400">/ {formatINR(dailyLimit)}</span>
              {selectedDay.spent === 0 ? (
                <span className="text-slate-400">No spend</span>
              ) : overBy > 0 ? (
                <span className="text-rose-500 font-semibold">
                  Over Limit by {formatINR(overBy)}
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  Within Limit
                </span>
              )}
            </div>
          </>
        ) : (
          <span className="text-slate-400 text-[11px]">
            Hover or tap any day to inspect spend vs daily budget limit.
          </span>
        )}
      </div>

      {/* GitHub-Style 7x16 Contribution Grid */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex flex-col gap-1">
          {/* Month Headers */}
          <div className="flex items-center gap-1 pl-7">
            {monthHeaders.map((m, idx) => (
              <span
                key={idx}
                className="w-3 sm:w-3.5 text-[10px] leading-none text-slate-400 font-medium"
              >
                {m}
              </span>
            ))}
          </div>

          <div className="flex items-start gap-1.5">
            {/* Day Labels */}
            <div className="grid grid-rows-7 gap-1 pr-1">
              {DAY_LABELS.map((d, i) => (
                <span
                  key={i}
                  className="h-3 sm:h-3.5 text-[10px] leading-3 sm:leading-3.5 text-slate-400"
                >
                  {d}
                </span>
              ))}
            </div>

            {/* Week Columns */}
            <div className="flex gap-1">
              {columns.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-1">
                  {week.map((cell) => {
                    const isSelected = selectedDay?.key === cell.key;
                    return (
                      <button
                        key={cell.key}
                        type="button"
                        disabled={cell.isFuture}
                        aria-label={`${cell.key}: ${formatINR(cell.spent)} spent`}
                        onMouseEnter={() => !cell.isFuture && setSelectedDay(cell)}
                        onFocus={() => !cell.isFuture && setSelectedDay(cell)}
                        onClick={() => {
                          if (cell.isFuture) return;
                          triggerHaptic(8);
                          setSelectedDay(cell);
                        }}
                        className={`w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-[3px] ${getCellStyle(
                          cell.spent,
                          dailyLimit,
                          cell.isFuture
                        )} ${
                          cell.isFuture
                            ? "cursor-default"
                            : `cursor-pointer transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                                prefersReducedMotion ? "" : "hover:scale-125"
                              }`
                        } ${isSelected ? "ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-[#111827]" : ""}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-end gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
        <span>Less / Under Budget</span>
        <span className="w-2.5 h-2.5 rounded-[2px] bg-slate-200/70 dark:bg-slate-800/80" />
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#86EFAC] dark:bg-[#4ADE80]/85" />
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#34D399] dark:bg-[#10B981]" />
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#F59E0B]" />
        <span className="w-2.5 h-2.5 rounded-[2px] bg-[#EF4444] dark:bg-[#DC2626]" />
        <span>Over Limit</span>
      </div>
    </section>
  );
}
