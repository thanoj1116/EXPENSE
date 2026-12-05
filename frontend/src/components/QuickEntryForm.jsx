import { useEffect, useState } from "react";
import { Brain, Sparkles } from "lucide-react";
import { CATEGORIES, CATEGORY_META } from "../utils/format";
import SwipeToPay from "./SwipeToPay";

export default function QuickEntryForm({ onExpenseAdded }) {
  const [amount, setAmount] = useState("");
  const [merchant, setMerchant] = useState("");
  const [note, setNote] = useState("");
  const [prediction, setPrediction] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [isOverridden, setIsOverridden] = useState(false);
  const [tagging, setTagging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const trimmed = merchant.trim();
    const numAmount = Number(amount);
    if (!trimmed || !(numAmount > 0)) {
      setPrediction(null);
      if (!isOverridden) setSelectedCategory("");
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setTagging(true);
      try {
        const res = await fetch("/api/expenses/categorize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ merchant: trimmed, amount: numAmount, note: note.trim() }),
          signal: controller.signal,
        });
        if (!res.ok) return;
        const data = await res.json();
        setPrediction(data);
        if (!isOverridden) {
          setSelectedCategory(data.category);
        }
      } catch (err) {
        if (err.name !== "AbortError") setPrediction(null);
      } finally {
        setTagging(false);
      }
    }, 260);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [merchant, amount, note, isOverridden]);

  function handleCategoryChange(e) {
    const next = e.target.value;
    setSelectedCategory(next);
    setIsOverridden(Boolean(prediction && next !== prediction.category) || !prediction);
  }

  async function handleSubmit(e) {
    e?.preventDefault();
    setError("");
    const numAmount = Number(amount);
    if (!(numAmount > 0) || !merchant.trim()) {
      setError("Enter a valid INR amount and merchant.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numAmount,
          merchant: merchant.trim(),
          note: note.trim(),
          category: selectedCategory || undefined,
          confidence: isOverridden ? 1.0 : prediction?.confidence,
          is_manual_override: isOverridden,
          is_auto_learned: Boolean(!isOverridden && prediction?.auto_learned),
        }),
      });
      if (!res.ok) throw new Error("Failed to log expense");
      const data = await res.json();
      onExpenseAdded(data);
      setAmount("");
      setMerchant("");
      setNote("");
      setPrediction(null);
      setSelectedCategory("");
      setIsOverridden(false);
    } catch (err) {
      setError(err.message || "Error saving expense");
    } finally {
      setSubmitting(false);
    }
  }

  const activeCategory = selectedCategory || prediction?.category || "Other";
  const meta = CATEGORY_META[activeCategory] || CATEGORY_META.Other;

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 flex flex-col gap-3.5 shadow-xs"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
          <Sparkles className="w-4 h-4 text-indigo-500" />
          New Expense
        </h2>

        <div className="flex items-center gap-1.5 text-xs">
          {tagging && <span className="text-slate-400">Tagging...</span>}
          {!tagging && prediction && (
            <>
              {prediction.auto_learned && !isOverridden && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30 font-medium">
                  <Brain className="w-3 h-3" />
                  Auto-learned
                </span>
              )}
              <span className={`px-2 py-0.5 rounded-full border font-medium ${meta.badge}`}>
                {activeCategory} · {Math.round((isOverridden ? 1 : prediction.confidence) * 100)}%
              </span>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-semibold">
            ₹
          </span>
          <input
            type="number"
            step="0.01"
            min="1"
            placeholder="Amount (INR)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
            className="w-full pl-7 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={handleCategoryChange}
          aria-label="Category override"
          className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          <option value="">Auto AI Category</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <input
        type="text"
        placeholder="Merchant (e.g. Swiggy, Uber, Netflix)"
        value={merchant}
        onChange={(e) => setMerchant(e.target.value)}
        required
        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      <input
        type="text"
        placeholder="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
      />

      {prediction?.reasoning && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          AI: {prediction.reasoning}
        </p>
      )}

      {error && <p className="text-xs text-rose-500">{error}</p>}

      <SwipeToPay onConfirm={handleSubmit} submitting={submitting} />
    </form>
  );
}
