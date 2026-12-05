import { useEffect, useRef } from "react";
import { Check, ChevronRight, CreditCard } from "lucide-react";
import { triggerHaptic, useMotionPrefs } from "../utils/motion";

export default function SwipeToPay({ onConfirm, submitting }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const trackRef = useRef(null);
  const thumbRef = useRef(null);
  const fillRef = useRef(null);
  const labelRef = useRef(null);
  const dragRef = useRef({ active: false, pointerId: null, startX: 0, maxTravel: 0, progress: 0 });

  const applyVisual = (x, progress, animate) => {
    const thumb = thumbRef.current;
    const fill = fillRef.current;
    const label = labelRef.current;
    const transition =
      animate && !prefersReducedMotion ? "transform 280ms cubic-bezier(0.22, 1, 0.36, 1)" : "none";
    const opacityTransition =
      animate && !prefersReducedMotion ? "opacity 220ms ease" : "none";

    if (thumb) {
      thumb.style.transition = transition;
      thumb.style.transform = `translate3d(${x}px, 0, 0)`;
    }
    if (fill) {
      fill.style.transition = transition;
      fill.style.transform = `scaleX(${progress})`;
    }
    if (label) {
      label.style.transition = opacityTransition;
      label.style.opacity = String(Math.max(0, 1 - progress * 1.45));
    }
  };

  useEffect(() => {
    if (!submitting) {
      applyVisual(0, 0, true);
    }
  }, [submitting, prefersReducedMotion]);

  async function confirmAction() {
    if (submitting) return;
    triggerHaptic(12);
    await onConfirm?.();
    applyVisual(0, 0, true);
  }

  function onPointerDown(e) {
    if (submitting) return;
    if (prefersReducedMotion) {
      confirmAction();
      return;
    }
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;

    const maxTravel = Math.max(0, track.clientWidth - thumb.clientWidth - 12);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      maxTravel,
      progress: 0,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
    applyVisual(0, 0, false);
  }

  function onPointerMove(e) {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId || submitting) return;
    const x = Math.min(d.maxTravel, Math.max(0, e.clientX - d.startX));
    const progress = d.maxTravel > 0 ? x / d.maxTravel : 0;
    d.progress = progress;
    applyVisual(x, progress, false);
  }

  function onPointerUp(e) {
    const d = dragRef.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    d.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (d.progress >= 0.82) {
      applyVisual(d.maxTravel, 1, true);
      confirmAction();
    } else {
      applyVisual(0, 0, true);
    }
  }

  function onKeyDown(e) {
    if (submitting) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      confirmAction();
    }
  }

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={submitting ? -1 : 0}
      aria-label="Swipe to Pay & Categorize"
      aria-disabled={submitting}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onKeyDown={onKeyDown}
      className={`relative h-14 w-full rounded-full border border-slate-300/80 dark:border-slate-700/80 bg-slate-200/85 dark:bg-slate-800/90 shadow-[inset_0_2px_6px_rgba(15,23,42,0.14)] dark:shadow-[inset_0_2px_6px_rgba(0,0,0,0.45)] overflow-hidden select-none touch-none flex items-center px-1.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
        submitting ? "opacity-60 cursor-wait" : "cursor-grab active:cursor-grabbing"
      }`}
    >
      <div
        ref={fillRef}
        style={{ transform: "scaleX(0)", transformOrigin: "left", willChange: "transform" }}
        className="absolute inset-0 rounded-full bg-emerald-500/20 dark:bg-emerald-400/20 pointer-events-none"
      />

      <span
        ref={labelRef}
        className="w-full text-center pl-11 pr-5 text-xs sm:text-sm font-semibold tracking-tight text-slate-700 dark:text-slate-200 pointer-events-none"
      >
        {submitting ? "Processing..." : "Swipe to Pay & Categorize"}
      </span>

      <div
        ref={thumbRef}
        style={{ transform: "translate3d(0px, 0, 0)", willChange: "transform" }}
        className="absolute left-1.5 top-1.5 bottom-1.5 w-11 rounded-full bg-white text-slate-900 shadow-md flex items-center justify-center pointer-events-none"
      >
        {submitting ? (
          <Check className="w-4 h-4 text-emerald-600" />
        ) : prefersReducedMotion ? (
          <CreditCard className="w-4 h-4 text-slate-800" />
        ) : (
          <ChevronRight className="w-4 h-4 text-slate-800" />
        )}
      </div>
    </div>
  );
}
