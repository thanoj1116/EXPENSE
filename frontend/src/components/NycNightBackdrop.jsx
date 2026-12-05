import { useEffect, useState } from "react";

const GLINTS = [
  { left: "14%", top: "24%", delay: "0s", dur: "4.2s", color: "bg-amber-200/70" },
  { left: "26%", top: "36%", delay: "1.4s", dur: "5.1s", color: "bg-sky-200/60" },
  { left: "41%", top: "19%", delay: "0.7s", dur: "4.6s", color: "bg-amber-100/70" },
  { left: "63%", top: "28%", delay: "2.1s", dur: "5.4s", color: "bg-amber-200/65" },
  { left: "77%", top: "22%", delay: "1.1s", dur: "4.8s", color: "bg-sky-100/60" },
  { left: "86%", top: "39%", delay: "2.8s", dur: "5.6s", color: "bg-amber-200/65" },
];

const STREAKS = [
  { bottom: "16%", dur: "9s", delay: "0s", dir: "right", color: "from-transparent via-amber-200/55 to-amber-100/80", w: "w-32" },
  { bottom: "11%", dur: "11.5s", delay: "3.2s", dir: "left", color: "from-rose-400/75 via-rose-500/45 to-transparent", w: "w-36" },
  { bottom: "21%", dur: "13s", delay: "1.8s", dir: "right", color: "from-transparent via-sky-200/40 to-white/65", w: "w-24" },
];

export default function NycNightBackdrop() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    const el = document.documentElement;
    const sync = () => setIsDark(el.classList.contains("dark"));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ["class"] });
    return () => obs.disconnect();
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none overflow-hidden transition-opacity duration-500 ${
        isDark ? "opacity-100" : "opacity-0"
      }`}
    >
      <style>{`
        @keyframes nycGlint {
          0%, 100% { opacity: 0.15; }
          50% { opacity: 0.85; }
        }
        @keyframes nycStreakRight {
          0% { transform: translate3d(-25vw, 0, 0); opacity: 0; }
          15% { opacity: 0.75; }
          85% { opacity: 0.75; }
          100% { transform: translate3d(115vw, 0, 0); opacity: 0; }
        }
        @keyframes nycStreakLeft {
          0% { transform: translate3d(115vw, 0, 0); opacity: 0; }
          15% { opacity: 0.7; }
          85% { opacity: 0.7; }
          100% { transform: translate3d(-25vw, 0, 0); opacity: 0; }
        }
        .nyc-glint { animation: nycGlint var(--dur) ease-in-out var(--delay) infinite; will-change: opacity; }
        .nyc-streak-r { animation: nycStreakRight var(--dur) linear var(--delay) infinite; will-change: transform, opacity; }
        .nyc-streak-l { animation: nycStreakLeft var(--dur) linear var(--delay) infinite; will-change: transform, opacity; }
        @media (prefers-reduced-motion: reduce) {
          .nyc-glint, .nyc-streak-r, .nyc-streak-l {
            animation: none !important;
            opacity: 0.3 !important;
          }
          .nyc-streak-r, .nyc-streak-l { display: none; }
        }
      `}</style>

      <img
        src="/nyc-night.jpg"
        alt=""
        className="object-cover w-full h-full select-none"
      />

      <div className="absolute inset-0 bg-gradient-to-b from-[#070b14]/80 via-[#0b1120]/75 to-[#070b14]/88" />

      {isDark && (
        <>
          {GLINTS.map((g, i) => (
            <span
              key={i}
              className={`nyc-glint absolute w-1.5 h-1.5 rounded-full blur-[1px] ${g.color}`}
              style={{ left: g.left, top: g.top, "--dur": g.dur, "--delay": g.delay }}
            />
          ))}

          {STREAKS.map((s, i) => (
            <span
              key={i}
              className={`${s.dir === "right" ? "nyc-streak-r" : "nyc-streak-l"} absolute left-0 h-[2px] ${s.w} rounded-full bg-gradient-to-r ${s.color} blur-[0.5px]`}
              style={{ bottom: s.bottom, "--dur": s.dur, "--delay": s.delay }}
            />
          ))}
        </>
      )}
    </div>
  );
}
