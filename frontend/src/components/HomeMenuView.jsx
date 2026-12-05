import { ArrowRight } from "lucide-react";
import { useMotionPrefs } from "../utils/motion";
import CursorOwl from "./CursorOwl";

export default function HomeMenuView({ onNavigate }) {
  const { prefersReducedMotion } = useMotionPrefs();

  return (
    <>
      <section className="rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-[#F8FAFC]/90 dark:bg-[#111827]/90 backdrop-blur-sm px-5 py-4 sm:px-7 sm:py-5 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h2
            style={{ fontFamily: "'Cinzel', Georgia, serif" }}
            className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate"
          >
            Sovereign Clarity for Every Rupee
          </h2>
          <p
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400"
          >
            Instant AI expense categorization in INR (₹) with calm monthly budget control.
          </p>
        </div>

        <div
          style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          className="flex items-center gap-2 shrink-0"
        >
          <button
            type="button"
            onClick={() => onNavigate?.("categorize")}
            className={`inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs cursor-pointer transition-[transform,opacity] duration-200 motion-reduce:transition-none ${
              prefersReducedMotion ? "" : "hover:-translate-y-0.5 active:scale-95"
            }`}
          >
            <span>Categorize &amp; Pay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("dashboard")}
            className={`inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer transition-[transform,opacity] duration-200 hover:border-indigo-400 motion-reduce:transition-none ${
              prefersReducedMotion ? "" : "active:scale-95"
            }`}
          >
            Dashboard
          </button>
        </div>
      </div>

      </section>

      <CursorOwl />
    </>
  );
}
