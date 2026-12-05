import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, BarChart3, Globe } from "lucide-react";
import { CATEGORY_META, formatINR } from "../utils/format";
import { triggerHaptic, useMotionPrefs } from "../utils/motion";
import ExpenseGlobeView from "./ExpenseGlobeView";

export default function CategoryBreakdown({ breakdown = [], expenses = [] }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [mode, setMode] = useState("graph"); // "graph" | "globe"
  const [morphing, setMorphing] = useState(false);
  const [morphPhase, setMorphPhase] = useState("idle"); // "idle" | "out" | "in"

  const pinchRef = useRef({ startDist: null });
  const rafRef = useRef(null);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const switchMode = useCallback(
    (nextMode) => {
      if (nextMode === mode || morphing) return;
      triggerHaptic(10);

      if (prefersReducedMotion) {
        setMode(nextMode);
        return;
      }

      setMorphing(true);
      setMorphPhase("out");

      const start = performance.now();
      const stepOut = (now) => {
        if (now - start < 170) {
          rafRef.current = requestAnimationFrame(stepOut);
          return;
        }
        setMode(nextMode);
        setMorphPhase("in");
        const inStart = performance.now();
        const stepIn = (t) => {
          if (t - inStart < 220) {
            rafRef.current = requestAnimationFrame(stepIn);
            return;
          }
          setMorphPhase("idle");
          setMorphing(false);
        };
        rafRef.current = requestAnimationFrame(stepIn);
      };
      rafRef.current = requestAnimationFrame(stepOut);
    },
    [mode, morphing, prefersReducedMotion]
  );

  function handleTouchStart(e) {
    if (mode !== "graph" || e.touches.length !== 2) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    pinchRef.current.startDist = Math.hypot(dx, dy);
  }

  function handleTouchMove(e) {
    if (mode !== "graph" || e.touches.length !== 2 || !pinchRef.current.startDist) return;
    const dx = e.touches[0].clientX - e.touches[1].clientX;
    const dy = e.touches[0].clientY - e.touches[1].clientY;
    const scale = Math.hypot(dx, dy) / pinchRef.current.startDist;
    if (scale > 1.15) {
      pinchRef.current.startDist = null;
      switchMode("globe");
    }
  }

  function handleWheel(e) {
    if (mode === "graph" && (e.ctrlKey || e.metaKey) && e.deltaY < -12) {
      e.preventDefault();
      switchMode("globe");
    }
  }

  const cardStyle = prefersReducedMotion
    ? { transition: "opacity 150ms ease", opacity: 1 }
    : {
        borderRadius: morphPhase === "out" ? "999px" : "16px",
        transform:
          morphPhase === "out"
            ? "scale(0.86) rotate(-6deg)"
            : morphPhase === "in"
              ? "scale(1) rotate(0deg)"
              : "scale(1) rotate(0deg)",
        opacity: morphPhase === "out" ? 0.35 : 1,
        transition:
          "transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease, border-radius 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      };

  return (
    <div
      style={cardStyle}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onWheel={handleWheel}
      onDoubleClick={() => {
        if (mode === "graph") switchMode("globe");
      }}
      className="border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs will-change-transform"
    >
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            {mode === "globe" ? "Spend Globe" : "Category Breakdown"}
          </h3>
          {mode === "graph" && (
            <span className="hidden sm:inline text-[11px] text-slate-400">
              Pinch or double-click
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => switchMode(mode === "graph" ? "globe" : "graph")}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
        >
          {mode === "graph" ? (
            <>
              <Globe className="w-3.5 h-3.5 text-indigo-500" />
              Globe View
            </>
          ) : (
            <>
              <BarChart3 className="w-3.5 h-3.5 text-indigo-500" />
              Graph View
            </>
          )}
        </button>
      </div>

      {mode === "globe" ? (
        <ExpenseGlobeView
          breakdown={breakdown}
          expenses={expenses}
          onBack={() => switchMode("graph")}
          prefersReducedMotion={prefersReducedMotion}
        />
      ) : (
        <div className="space-y-3">
          {breakdown.map((item) => {
            const budgetPct = item.budget_pct || 0;
            const isOver = budgetPct >= 100;
            const isWarn = budgetPct >= 80 && budgetPct < 100;
            const barColor = isOver
              ? "bg-rose-500"
              : isWarn
                ? "bg-amber-500"
                : "bg-indigo-500";
            const scale = Math.min(1, budgetPct / 100);

            return (
              <div key={item.category} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: CATEGORY_META[item.category]?.color || "#64748b" }}
                    />
                    {item.category}
                    {(isWarn || isOver) && (
                      <AlertTriangle
                        className={`w-3.5 h-3.5 ${isOver ? "text-rose-500" : "text-amber-500"}`}
                        title={isOver ? "Over budget (100%+)" : "Near limit (80%+)"}
                      />
                    )}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {formatINR(item.amount)} / {formatINR(item.budget_target)} ({item.percentage}%)
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full w-full rounded-full gpu-bar ${barColor}`}
                    style={{ transform: `scaleX(${scale})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
