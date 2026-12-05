import { useCallback, useEffect, useRef, useState } from "react";
import { Receipt, X } from "lucide-react";
import { CATEGORY_META, formatINR } from "../utils/format";
import { useMotionPrefs } from "../utils/motion";

export default function ReceiptBanner({ receipt, onDismiss }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [shown, setShown] = useState(false);
  const [hovered, setHovered] = useState(false);
  const retractTimerRef = useRef(null);
  const cleanupTimerRef = useRef(null);

  const clearTimers = useCallback(() => {
    if (retractTimerRef.current) clearTimeout(retractTimerRef.current);
    if (cleanupTimerRef.current) clearTimeout(cleanupTimerRef.current);
  }, []);

  const triggerRetract = useCallback(() => {
    clearTimers();
    setShown(false);
    cleanupTimerRef.current = setTimeout(() => {
      onDismiss();
    }, prefersReducedMotion ? 180 : 460);
  }, [clearTimers, onDismiss, prefersReducedMotion]);

  useEffect(() => {
    if (!receipt) {
      setShown(false);
      return;
    }
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [receipt]);

  useEffect(() => {
    if (!receipt || !shown || hovered) return;
    retractTimerRef.current = setTimeout(triggerRetract, 4000);
    return () => {
      if (retractTimerRef.current) clearTimeout(retractTimerRef.current);
    };
  }, [receipt, shown, hovered, triggerRetract]);

  useEffect(() => clearTimers, [clearTimers]);

  if (!receipt) return null;

  const meta = CATEGORY_META[receipt.category] || CATEGORY_META.Other;
  const timestamp = receipt.created_at
    ? new Date(receipt.created_at).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const motionStyle = prefersReducedMotion
    ? {
        transform: "translateY(16px)",
        opacity: shown ? 1 : 0,
        transition: "opacity 180ms ease",
      }
    : {
        transform: shown ? "translateY(16px)" : "translateY(-110%)",
        opacity: shown ? 1 : 0.85,
        transition:
          "transform 450ms cubic-bezier(0.22, 1, 0.36, 1), opacity 300ms ease",
      };

  return (
    <div className="fixed top-0 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,370px)] pointer-events-none">
      <div
        role="status"
        aria-live="polite"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={motionStyle}
        className="pointer-events-auto will-change-transform drop-shadow-xl"
      >
        {/* Thermal Receipt Body */}
        <div className="rounded-t-xl border-x border-t border-slate-200 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#111827] px-4 pt-3.5 pb-3 font-mono text-xs">
          <div className="flex items-center justify-between border-b border-dashed border-slate-300 dark:border-slate-700 pb-2 mb-2.5">
            <span className="flex items-center gap-1.5 font-semibold tracking-wide text-slate-700 dark:text-slate-200">
              <Receipt className="w-3.5 h-3.5 text-emerald-500" />
              RECEIPT #{receipt.id}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-slate-400">{timestamp}</span>
              <button
                type="button"
                onClick={triggerRetract}
                aria-label="Close receipt"
                className="p-0.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-3">
            <span className="font-sans text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {receipt.merchant}
            </span>
            <span className="text-base font-bold text-slate-900 dark:text-white shrink-0">
              {formatINR(receipt.amount)}
            </span>
          </div>

          {receipt.note && (
            <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {receipt.note}
            </p>
          )}

          <div className="flex items-center justify-between mt-3 pt-2 border-t border-dashed border-slate-300 dark:border-slate-700">
            <span className={`font-sans px-2 py-0.5 rounded-full border text-[11px] font-medium ${meta.badge}`}>
              {receipt.category}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {receipt.is_auto_learned
                ? "Auto-learned 100%"
                : `AI ${Math.round((receipt.confidence || 0) * 100)}% conf`}
            </span>
          </div>
        </div>

        {/* Serrated / Zigzag Thermal Bottom Edge SVG */}
        <svg
          viewBox="0 0 360 12"
          preserveAspectRatio="none"
          className="w-full h-3 block text-[#F8FAFC] dark:text-[#111827]"
          aria-hidden="true"
        >
          <path
            fill="currentColor"
            d="M0,0 L360,0 L360,2 L350,11 L340,2 L330,11 L320,2 L310,11 L300,2 L290,11 L280,2 L270,11 L260,2 L250,11 L240,2 L230,11 L220,2 L210,11 L200,2 L190,11 L180,2 L170,11 L160,2 L150,11 L140,2 L130,11 L120,2 L110,11 L100,2 L90,11 L80,2 L70,11 L60,2 L50,11 L40,2 L30,11 L20,2 L10,11 L0,2 Z"
          />
        </svg>
      </div>
    </div>
  );
}
