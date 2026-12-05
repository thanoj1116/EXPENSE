export const CATEGORIES = [
  "Food",
  "Transit",
  "Subscriptions",
  "Bills",
  "Shopping",
  "Savings",
  "Other",
];

export const CATEGORY_META = {
  Food: { color: "#f97316", badge: "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/30" },
  Transit: { color: "#0ea5e9", badge: "bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/30" },
  Subscriptions: { color: "#a855f7", badge: "bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/30" },
  Bills: { color: "#eab308", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30" },
  Shopping: { color: "#ec4899", badge: "bg-pink-500/15 text-pink-600 dark:text-pink-300 border-pink-500/30" },
  Savings: { color: "#10b981", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30" },
  Other: { color: "#64748b", badge: "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30" },
};

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(value) {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? inrFormatter.format(num) : inrDecimalFormatter.format(num);
}
