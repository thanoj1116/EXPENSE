import { useEffect, useRef } from "react";
import { useMotionPrefs } from "../utils/motion";

export default function CursorOwl() {
  const { prefersReducedMotion } = useMotionPrefs();
  const rootRef = useRef(null);
  const headRef = useRef(null);
  const leftIrisRef = useRef(null);
  const rightIrisRef = useRef(null);

  useEffect(() => {
    const resetTransforms = () => {
      if (headRef.current) headRef.current.style.transform = "translate3d(0px, 0px, 0px) rotate(0deg)";
      if (leftIrisRef.current) leftIrisRef.current.style.transform = "translate3d(0px, 0px, 0px)";
      if (rightIrisRef.current) rightIrisRef.current.style.transform = "translate3d(0px, 0px, 0px)";
    };

    if (prefersReducedMotion) {
      resetTransforms();
      return;
    }

    let rafId = 0;
    const pointer = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

    const update = () => {
      rafId = 0;
      const el = rootRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.36;

      const dx = pointer.x - cx;
      const dy = pointer.y - cy;
      const dist = Math.hypot(dx, dy) || 1;

      const nx = dx / dist;
      const ny = dy / dist;
      const strength = Math.min(dist / 320, 1);

      const px = (nx * 4.4 * strength).toFixed(2);
      const py = (ny * 3.8 * strength).toFixed(2);
      const hx = (nx * 3.2 * strength).toFixed(2);
      const hy = (ny * 2.2 * strength).toFixed(2);
      const rot = (nx * 5.8 * strength).toFixed(2);

      if (headRef.current) {
        headRef.current.style.transform = `translate3d(${hx}px, ${hy}px, 0px) rotate(${rot}deg)`;
      }
      const irisTransform = `translate3d(${px}px, ${py}px, 0px)`;
      if (leftIrisRef.current) leftIrisRef.current.style.transform = irisTransform;
      if (rightIrisRef.current) rightIrisRef.current.style.transform = irisTransform;
    };

    const onPointerMove = (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      if (!rafId) rafId = requestAnimationFrame(update);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [prefersReducedMotion]);

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      style={{ transform: "translate3d(-50%, 0, 0)" }}
      className="fixed bottom-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none select-none w-64 sm:w-80 md:w-96"
    >
      <svg viewBox="0 0 260 220" className="w-full h-auto block overflow-visible">
        <defs>
          {/* Ambient ground shadow */}
          <radialGradient id="owlShadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#020617" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#020617" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#020617" stopOpacity="0" />
          </radialGradient>

          {/* Outer plumage */}
          <linearGradient id="owlPlumage" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#473b35" />
            <stop offset="48%" stopColor="#322924" />
            <stop offset="100%" stopColor="#1e1815" />
          </linearGradient>

          {/* Wing covert shading */}
          <linearGradient id="owlWing" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5c4d44" />
            <stop offset="60%" stopColor="#362c27" />
            <stop offset="100%" stopColor="#191412" />
          </linearGradient>

          {/* Warm chest down */}
          <radialGradient id="owlChest" cx="50%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#efe4d4" />
            <stop offset="55%" stopColor="#cbb89d" />
            <stop offset="100%" stopColor="#8b7762" />
          </radialGradient>

          {/* Head crown & facial disc */}
          <radialGradient id="owlHeadGrad" cx="50%" cy="38%" r="62%">
            <stop offset="0%" stopColor="#5b4c43" />
            <stop offset="62%" stopColor="#352b26" />
            <stop offset="100%" stopColor="#201916" />
          </radialGradient>

          <radialGradient id="owlDisc" cx="50%" cy="48%" r="55%">
            <stop offset="0%" stopColor="#e8dac5" />
            <stop offset="72%" stopColor="#bfa98e" />
            <stop offset="100%" stopColor="#6f5d4e" />
          </radialGradient>

          {/* Realistic amber/gold iris */}
          <radialGradient id="owlIris" cx="45%" cy="42%" r="54%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="35%" stopColor="#f59e0b" />
            <stop offset="78%" stopColor="#b45309" />
            <stop offset="94%" stopColor="#451a03" />
            <stop offset="100%" stopColor="#1c1917" />
          </radialGradient>

          {/* Horn beak */}
          <linearGradient id="owlBeak" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="50%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
        </defs>

        {/* Soft ambient shadow at base */}
        <ellipse cx="130" cy="216" rx="92" ry="10" fill="url(#owlShadow)" />

        {/* Torso / Body */}
        <path
          d="M54 220 C54 148, 78 104, 130 104 C182 104, 206 148, 206 220 Z"
          fill="url(#owlPlumage)"
        />

        {/* Layered Chest Plumage */}
        <path
          d="M78 220 C78 158, 96 126, 130 126 C164 126, 182 158, 182 220 Z"
          fill="url(#owlChest)"
        />
        {/* Subtle feather barring */}
        <g stroke="#6b5847" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity="0.45">
          <path d="M104 150 Q116 156 128 150 M132 150 Q144 156 156 150" />
          <path d="M96 168 Q112 175 128 168 M132 168 Q148 175 164 168" />
          <path d="M92 186 Q110 194 128 186 M132 186 Q150 194 168 186" />
          <path d="M88 204 Q108 212 128 204 M132 204 Q152 212 172 204" />
        </g>

        {/* Layered Wings */}
        <path
          d="M52 216 C44 176, 52 134, 78 118 C74 150, 74 186, 80 218 Z"
          fill="url(#owlWing)"
        />
        <path
          d="M208 216 C216 176, 208 134, 182 118 C186 150, 186 186, 180 218 Z"
          fill="url(#owlWing)"
        />
        <g stroke="#857061" strokeWidth="1.2" opacity="0.38" fill="none">
          <path d="M60 152 Q68 158 75 150" />
          <path d="M56 174 Q66 182 75 172" />
          <path d="M55 196 Q66 204 77 195" />
          <path d="M200 152 Q192 158 185 150" />
          <path d="M204 174 Q194 182 185 172" />
          <path d="M205 196 Q194 204 183 195" />
        </g>

        {/* Head Group */}
        <g ref={headRef} style={{ transformOrigin: "130px 80px", willChange: "transform" }}>
          {/* Feathered Ear Tufts */}
          <path d="M74 52 L54 16 L84 36 L94 42 Z" fill="url(#owlPlumage)" />
          <path d="M62 24 L76 42" stroke="#8b7762" strokeWidth="1.5" opacity="0.55" />
          <path d="M186 52 L206 16 L176 36 L166 42 Z" fill="url(#owlPlumage)" />
          <path d="M198 24 L184 42" stroke="#8b7762" strokeWidth="1.5" opacity="0.55" />

          {/* Main Cranium */}
          <ellipse cx="130" cy="78" rx="64" ry="50" fill="url(#owlHeadGrad)" />

          {/* Heart-shaped Facial Disc */}
          <path
            d="M74 74 C74 48, 108 42, 130 62 C152 42, 186 48, 186 74 C186 106, 154 118, 130 118 C106 118, 74 106, 74 74 Z"
            fill="url(#owlDisc)"
          />
          {/* Brow ridge V-feathers */}
          <path
            d="M84 54 Q112 58 130 74 Q148 58 176 54"
            stroke="#2a211d"
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />

          {/* Eye Sockets */}
          <circle cx="102" cy="78" r="20" fill="#171210" />
          <circle cx="158" cy="78" r="20" fill="#171210" />

          {/* Left Realistic Iris + Pupil + Corneal Catchlights */}
          <g ref={leftIrisRef} style={{ willChange: "transform" }}>
            <circle cx="102" cy="78" r="17.5" fill="url(#owlIris)" />
            <circle cx="102" cy="78" r="8.6" fill="#09090b" />
            <circle cx="107.2" cy="72.4" r="3.4" fill="#ffffff" opacity="0.92" />
            <circle cx="97.5" cy="83.2" r="1.4" fill="#fef3c7" opacity="0.65" />
          </g>

          {/* Right Realistic Iris + Pupil + Corneal Catchlights */}
          <g ref={rightIrisRef} style={{ willChange: "transform" }}>
            <circle cx="158" cy="78" r="17.5" fill="url(#owlIris)" />
            <circle cx="158" cy="78" r="8.6" fill="#09090b" />
            <circle cx="163.2" cy="72.4" r="3.4" fill="#ffffff" opacity="0.92" />
            <circle cx="153.5" cy="83.2" r="1.4" fill="#fef3c7" opacity="0.65" />
          </g>

          {/* Shaded Hooked Beak */}
          <path
            d="M122 86 C126 82, 134 82, 138 86 L133 103 C131 107, 129 107, 127 103 Z"
            fill="url(#owlBeak)"
          />
          <path d="M130 84 L130 104" stroke="#94a3b8" strokeWidth="1" opacity="0.45" />
        </g>
      </svg>
    </div>
  );
}
