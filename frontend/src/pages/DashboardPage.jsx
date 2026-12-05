import { TrendingUp, Wallet, Zap } from "lucide-react";
import CategoryBreakdown from "../components/CategoryBreakdown";
import DailyBudgetHeatmap from "../components/DailyBudgetHeatmap";
import ExpenseLedger from "../components/ExpenseLedger";
import { formatINR } from "../utils/format";

export default function DashboardPage({
  dashboard,
  expenses,
  totalSpend,
  budgetTotal,
  remainingBudget,
  topCategory,
  categoryFilter,
  onCategoryFilter,
  searchQuery,
  onSearchQuery,
  monthFilter,
  onMonthFilter,
  onCorrectCategory,
}) {
  return (
    <div>
      {/* 3-Card KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Spent</span>
            <Wallet className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="font-mono text-2xl font-bold mt-2">{formatINR(totalSpend)}</p>
          <p className="text-[11px] text-slate-400 mt-1">
            {dashboard?.month || "Current month"}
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

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Top Category</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2 truncate">{topCategory.category}</p>
          <p className="font-mono text-[11px] text-slate-400 mt-1">
            {formatINR(topCategory.amount)} spent
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5">
          <CategoryBreakdown breakdown={dashboard?.category_breakdown || []} expenses={expenses} />
        </div>
        <div className="lg:col-span-7">
          <ExpenseLedger
            expenses={expenses}
            categoryFilter={categoryFilter}
            onCategoryFilter={onCategoryFilter}
            searchQuery={searchQuery}
            onSearchQuery={onSearchQuery}
            monthFilter={monthFilter}
            onMonthFilter={onMonthFilter}
            onCorrectCategory={onCorrectCategory}
          />
        </div>
      </div>

      <div className="mt-5">
        <DailyBudgetHeatmap expenses={expenses} monthlyBudget={budgetTotal} />
      </div>
    </div>
  );
}
