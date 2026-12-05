import { Check, Pencil, TrendingUp, Wallet, X } from "lucide-react";
import CategoryBreakdown from "../components/CategoryBreakdown";
import DailyBudgetHeatmap from "../components/DailyBudgetHeatmap";
import { formatINR } from "../utils/format";

export default function BudgetsGoalsPage({
  dashboard,
  expenses,
  totalSpend,
  budgetTotal,
  remainingBudget,
  editingBudget,
  budgetInput,
  onStartEditBudget,
  onBudgetInputChange,
  onCancelEditBudget,
  onSaveBudget,
}) {
  return (
    <div className="flex flex-col gap-5">
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Monthly Budget</span>
            <Wallet className="w-4 h-4 text-indigo-500" />
          </div>
          {editingBudget ? (
            <form onSubmit={onSaveBudget} className="mt-2 flex items-center gap-2">
              <span className="text-slate-500 dark:text-slate-400">₹</span>
              <input
                type="number"
                min="1"
                step="1"
                autoFocus
                value={budgetInput}
                onChange={(e) => onBudgetInputChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") onCancelEditBudget();
                }}
                aria-label="Monthly budget in INR"
                className="w-32 bg-transparent border-b border-indigo-500 font-mono text-xl font-bold text-slate-900 dark:text-slate-100 focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Save budget"
                className="text-emerald-600 dark:text-emerald-400 hover:opacity-80 cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onCancelEditBudget}
                aria-label="Cancel budget edit"
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="font-mono text-2xl font-bold">{formatINR(budgetTotal)}</p>
              <button
                type="button"
                onClick={onStartEditBudget}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-indigo-400 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
                Edit
              </button>
            </div>
          )}
          <p className="text-[11px] text-slate-400 mt-1">
            {formatINR(totalSpend)} spent so far
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Remaining Budget</span>
            <TrendingUp
              className={`w-4 h-4 ${remainingBudget < 0 ? "text-rose-500" : "text-emerald-500"}`}
            />
          </div>
          <p
            className={`font-mono text-2xl font-bold mt-2 ${
              remainingBudget < 0 ? "text-rose-500" : ""
            }`}
          >
            {formatINR(remainingBudget)}
          </p>
          <p className="text-[11px] text-slate-400 mt-1">
            of {formatINR(budgetTotal)} monthly limit
          </p>
        </div>
      </section>

      <CategoryBreakdown breakdown={dashboard?.category_breakdown || []} expenses={expenses} />

      <DailyBudgetHeatmap expenses={expenses} monthlyBudget={budgetTotal} />
    </div>
  );
}
