import { Brain, Check, Search } from "lucide-react";
import { CATEGORIES, CATEGORY_META, formatINR } from "../utils/format";

export default function ExpenseLedger({
  expenses,
  categoryFilter,
  onCategoryFilter,
  searchQuery,
  onSearchQuery,
  monthFilter,
  onMonthFilter,
  onCorrectCategory,
}) {
  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs h-full flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Transaction Ledger
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {expenses.length} entries · Inline edits auto-learn future rules
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQuery(e.target.value)}
              placeholder="Search merchant..."
              className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <input
            type="month"
            value={monthFilter}
            onChange={(e) => onMonthFilter(e.target.value)}
            aria-label="Filter by month"
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-xs text-slate-800 dark:text-slate-100"
          />
          {monthFilter && (
            <button
              type="button"
              onClick={() => onMonthFilter("")}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              All
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-1.5 mb-4">
        {["All", ...CATEGORIES].map((cat) => {
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => onCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border cursor-pointer ${
                active
                  ? "bg-indigo-600 text-white border-indigo-600"
                  : "bg-white dark:bg-[#0B0F19] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {expenses.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-12 text-center">
          No matching transactions found.
        </p>
      ) : (
        <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
          {expenses.map((exp) => {
            const meta = CATEGORY_META[exp.category] || CATEGORY_META.Other;
            return (
              <div
                key={exp.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {exp.merchant}
                    </span>

                    {exp.is_auto_learned && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 text-[10px] font-medium">
                        <Brain className="w-3 h-3" />
                        Auto-learned
                      </span>
                    )}

                    {exp.is_manual_override && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-medium">
                        <Check className="w-3 h-3" />
                        Learned rule
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {exp.note ? `${exp.note} · ` : ""}
                    {new Date(exp.created_at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                    {!exp.is_manual_override && !exp.is_auto_learned && (
                      <> · AI {Math.round(exp.confidence * 100)}%</>
                    )}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <select
                    value={exp.category}
                    onChange={(e) => onCorrectCategory(exp.id, e.target.value)}
                    aria-label={`Category for ${exp.merchant}`}
                    className={`px-2.5 py-1 rounded-full border text-xs font-medium cursor-pointer focus:outline-none ${meta.badge}`}
                  >
                    {CATEGORIES.map((cat) => (
                      <option
                        key={cat}
                        value={cat}
                        className="bg-white dark:bg-[#111827] text-slate-900 dark:text-slate-100"
                      >
                        {cat}
                      </option>
                    ))}
                  </select>

                  <span className="font-mono text-sm font-bold text-slate-900 dark:text-white min-w-[88px] text-right">
                    {formatINR(exp.amount)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
