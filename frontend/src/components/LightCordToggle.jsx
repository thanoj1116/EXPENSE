import { useRef, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { triggerHaptic, useMotionPrefs } from "../utils/motion";

export default function LightCordToggle({ dark, onToggle }) {
  const { prefersReducedMotion } = useMotionPrefs();
  const [dragY, setDragY] = useState(0);
  const [bounceKey, setBounceKey] = useState(0);
  const dragState = useRef({ active: false, startY: 0, maxDy: 0 });

  function fireToggle() {
    triggerHaptic(12);
    if (!prefersReducedMotion) {
      setBounceKey((k) => k + 1);
    }
    onToggle();
  }

  function handlePointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = { active: true, startY: e.clientY, maxDy: 0 };
  }

  function handlePointerMove(e) {
    if (!dragState.current.active) return;
    const dy = Math.max(0, Math.min(44, e.clientY - dragState.current.startY));
    dragState.current.maxDy = Math.max(dragState.current.maxDy, Math.abs(e.clientY - dragState.current.startY));
    if (!prefersReducedMotion) {
      setDragY(dy);
    }
  }

  function handlePointerUp(e) {
    if (!dragState.current.active) return;
    const dy = e.clientY - dragState.current.startY;
    const wasTap = dragState.current.maxDy < 6;
    dragState.current.active = false;
    setDragY(0);

    if (dy > 24 || wasTap) {
      fireToggle();
    }
  }

  function handlePointerCancel() {
    dragState.current.active = false;
    setDragY(0);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fireToggle();
    }
  }

  const isPulledPastThreshold = dragY > 24;

  return (
    <div className="relative flex flex-col items-center select-none touch-none overflow-hidden pt-0 pb-2 px-2">
      <button
        type="button"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerCancel}
        onKeyDown={handleKeyDown}
        aria-label={dark ? "Pull cord to switch to light mode" : "Pull cord to switch to dark mode"}
        title="Click or pull down to toggle theme"
        className="group relative flex flex-col items-center focus:outline-none cursor-grab active:cursor-grabbing"
      >
        <div
          key={bounceKey}
          style={{
            transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
            transition: dragY > 0 ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className={`flex flex-col items-center ${
            bounceKey > 0 && dragY === 0 && !prefersReducedMotion ? "animate-cord-bounce" : ""
          }`}
        >
          {/* Extra upper cord hidden above top edge reveals smoothly via translateY */}
          <svg
            width="12"
            height="56"
            viewBox="0 0 12 56"
            className="-mt-7 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          >
            <line
              x1="6"
              y1="0"
              x2="6"
              y2="56"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="3 2"
            />
          </svg>

          <span
            className={`flex items-center justify-center gap-1 px-2.5 h-8 rounded-full border shadow-md transition-colors ${
              isPulledPastThreshold
                ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300"
                : "border-slate-300 dark:border-slate-700 bg-[#F8FAFC] dark:bg-[#111827] text-slate-700 dark:text-amber-300"
            }`}
          >
            {dark ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-700" />}
            <span className="text-[10px] font-semibold uppercase tracking-wider">
              {dark ? "Light" : "Dark"}
            </span>
          </span>
        </div>
      </button>
    </div>
  );
}
