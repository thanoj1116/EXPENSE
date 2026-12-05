import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Compass } from "lucide-react";
import { CATEGORY_META, formatINR } from "../utils/format";
import { triggerHaptic } from "../utils/motion";

const GLOBE_SIZE = 256;
const GLOBE_RADIUS = 104;

function projectPoint(lat, lon, yaw, pitch) {
  const cosLat = Math.cos(lat);
  const x0 = cosLat * Math.sin(lon);
  const y0 = Math.sin(lat);
  const z0 = cosLat * Math.cos(lon);

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const x1 = x0 * cosY + z0 * sinY;
  const z1 = -x0 * sinY + z0 * cosY;

  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const y2 = y0 * cosP - z1 * sinP;
  const z2 = y0 * sinP + z1 * cosP;

  return {
    x: GLOBE_SIZE / 2 + x1 * GLOBE_RADIUS,
    y: GLOBE_SIZE / 2 - y2 * GLOBE_RADIUS,
    z: z2,
  };
}

function buildGraticule(yaw, pitch) {
  const paths = [];
  const lats = [-Math.PI / 4, 0, Math.PI / 4];
  for (const lat of lats) {
    let seg = [];
    for (let i = 0; i <= 48; i++) {
      const lon = (i / 48) * Math.PI * 2;
      const p = projectPoint(lat, lon, yaw, pitch);
      if (p.z > 0) seg.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
      else if (seg.length > 1) {
        paths.push(seg.join(" "));
        seg = [];
      } else seg = [];
    }
    if (seg.length > 1) paths.push(seg.join(" "));
  }

  for (let m = 0; m < 4; m++) {
    const lon = (m / 4) * Math.PI;
    for (const dir of [0, Math.PI]) {
      let seg = [];
      for (let i = 0; i <= 36; i++) {
        const lat = -Math.PI / 2 + (i / 36) * Math.PI;
        const p = projectPoint(lat, lon + dir, yaw, pitch);
        if (p.z > 0) seg.push(`${p.x.toFixed(1)},${p.y.toFixed(1)}`);
        else if (seg.length > 1) {
          paths.push(seg.join(" "));
          seg = [];
        } else seg = [];
      }
      if (seg.length > 1) paths.push(seg.join(" "));
    }
  }
  return paths;
}

export default function ExpenseGlobeView({
  breakdown = [],
  expenses = [],
  onBack,
  prefersReducedMotion,
}) {
  const [rotation, setRotation] = useState({ yaw: 0.4, pitch: 0.22 });
  const [selectedId, setSelectedId] = useState(null);

  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
  });
  const pinchRef = useRef({ startDist: null });
  const rafRef = useRef(null);

  const nodes = useMemo(() => {
    const raw = [];
    for (const item of breakdown) {
      if (item.amount > 0) {
        raw.push({
          id: `cat-${item.category}`,
          label: item.category,
          sublabel: `${item.percentage}% of spend`,
          category: item.category,
          amount: item.amount,
          isCategory: true,
        });
      }
    }

    const byMerchant = new Map();
    for (const exp of expenses) {
      const prev = byMerchant.get(exp.merchant) || { amount: 0, category: exp.category, count: 0 };
      byMerchant.set(exp.merchant, {
        amount: prev.amount + Number(exp.amount || 0),
        category: exp.category,
        count: prev.count + 1,
      });
    }

    const topMerchants = [...byMerchant.entries()]
      .sort((a, b) => b[1].amount - a[1].amount)
      .slice(0, 6);

    for (const [merchant, info] of topMerchants) {
      raw.push({
        id: `mer-${merchant}`,
        label: merchant,
        sublabel: `${info.category} · ${info.count} txn`,
        category: info.category,
        amount: info.amount,
        isCategory: false,
      });
    }

    const total = Math.max(1, raw.length);
    return raw.map((item, idx) => {
      const y = 1 - ((idx + 0.5) / total) * 1.7 - 0.15;
      const lat = Math.asin(Math.max(-0.88, Math.min(0.88, y)));
      const lon = idx * 2.3999632;
      return {
        ...item,
        lat,
        lon,
        color: CATEGORY_META[item.category]?.color || "#6366f1",
      };
    });
  }, [breakdown, expenses]);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  function startInertia() {
    if (prefersReducedMotion) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const step = () => {
      const d = dragRef.current;
      if (d.active) return;
      d.vx *= 0.94;
      d.vy *= 0.94;
      if (Math.abs(d.vx) < 0.0005 && Math.abs(d.vy) < 0.0005) return;

      setRotation((r) => ({
        yaw: r.yaw + d.vx,
        pitch: Math.max(-1.25, Math.min(1.25, r.pitch + d.vy)),
      }));
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function handlePointerDown(e) {
    if (e.target.closest("[data-globe-node]")) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      lastX: e.clientX,
      lastY: e.clientY,
      vx: 0,
      vy: 0,
    };
  }

  function handlePointerMove(e) {
    const d = dragRef.current;
    if (!d.active) return;
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) d.moved = true;
    d.lastX = e.clientX;
    d.lastY = e.clientY;

    const dYaw = dx * 0.009;
    const dPitch = dy * 0.009;
    d.vx = dYaw;
    d.vy = dPitch;

    setRotation((r) => ({
      yaw: r.yaw + dYaw,
      pitch: Math.max(-1.25, Math.min(1.25, r.pitch + dPitch)),
    }));
  }

  function handlePointerUp() {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    startInertia();
  }

  function handleTouchStart(e) {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchRef.current.startDist = Math.hypot(dx, dy);
    }
  }

  function handleTouchMove(e) {
    if (e.touches.length === 2 && pinchRef.current.startDist) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const scale = Math.hypot(dx, dy) / pinchRef.current.startDist;
      if (scale < 0.85) {
        pinchRef.current.startDist = null;
        onBack();
      }
    }
  }

  function handleWheel(e) {
    if ((e.ctrlKey || e.metaKey) && e.deltaY > 18) {
      e.preventDefault();
      onBack();
    }
  }

  const graticule = useMemo(
    () => buildGraticule(rotation.yaw, rotation.pitch),
    [rotation.yaw, rotation.pitch]
  );

  const projectedNodes = useMemo(() => {
    return nodes
      .map((n) => {
        const p = projectPoint(n.lat, n.lon, rotation.yaw, rotation.pitch);
        return { ...n, ...p };
      })
      .sort((a, b) => a.z - b.z);
  }, [nodes, rotation.yaw, rotation.pitch]);

  const selectedNode = projectedNodes.find((n) => n.id === selectedId) || null;

  return (
    <div
      className="flex flex-col items-center gap-3 select-none"
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onWheel={handleWheel}
    >
      <div className="w-full flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Compass className="w-3.5 h-3.5 text-indigo-500" />
          Drag to spin · Tap pin to inspect
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-slate-700 dark:text-slate-200 hover:border-indigo-400 cursor-pointer"
        >
          <ArrowLeft className="w-3 h-3" />
          Back to Graph
        </button>
      </div>

      {/* 3D Shaded Globe Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-64 h-64 rounded-full cursor-grab active:cursor-grabbing touch-none overflow-hidden shadow-[inset_-18px_-22px_36px_rgba(15,23,42,0.35),0_12px_28px_rgba(15,23,42,0.18)] dark:shadow-[inset_-18px_-22px_40px_rgba(0,0,0,0.75),0_12px_28px_rgba(0,0,0,0.5)] border border-slate-300/70 dark:border-slate-700/80"
        style={{
          background:
            "radial-gradient(circle at 32% 28%, rgba(99,102,241,0.28), rgba(30,41,59,0.08) 52%, rgba(15,23,42,0.38) 100%)",
        }}
      >
        <svg
          width={GLOBE_SIZE}
          height={GLOBE_SIZE}
          viewBox={`0 0 ${GLOBE_SIZE} ${GLOBE_SIZE}`}
          className="absolute inset-0 pointer-events-none text-indigo-400/35 dark:text-indigo-300/25"
          aria-hidden="true"
        >
          {graticule.map((pts, i) => (
            <polyline
              key={i}
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
              points={pts}
            />
          ))}
        </svg>

        {projectedNodes.map((node) => {
          const isFront = node.z > -0.1;
          const scale = 0.72 + 0.34 * ((node.z + 1) / 2);
          const opacity = isFront ? Math.min(1, 0.3 + (node.z + 0.1) * 0.8) : 0.1;
          const isSelected = selectedId === node.id;

          return (
            <button
              key={node.id}
              type="button"
              data-globe-node
              disabled={!isFront}
              onClick={() => {
                triggerHaptic(10);
                setSelectedId((prev) => (prev === node.id ? null : node.id));
              }}
              style={{
                transform: `translate3d(${node.x}px, ${node.y}px, 0) translate(-50%, -50%) scale(${scale})`,
                opacity,
                zIndex: Math.round((node.z + 1) * 20),
              }}
              className={`absolute top-0 left-0 flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap will-change-transform cursor-pointer ${
                isSelected
                  ? "bg-indigo-600 text-white border-indigo-300 shadow-md"
                  : "bg-white/95 dark:bg-[#0B0F19]/95 text-slate-800 dark:text-slate-100 border-slate-300/80 dark:border-slate-700 shadow-xs"
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: node.color }}
              />
              <span>{node.label}</span>
            </button>
          );
        })}
      </div>

      {/* Selected Node Tooltip */}
      <div className="w-full min-h-[42px] flex items-center justify-center">
        {selectedNode ? (
          <div className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] px-3 py-2 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: selectedNode.color }}
                />
                {selectedNode.label}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {selectedNode.sublabel}
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white shrink-0">
              {formatINR(selectedNode.amount)}
            </span>
          </div>
        ) : (
          <p className="text-[11px] text-slate-400">
            Pinch-in or click Back to return to flat breakdown
          </p>
        )}
      </div>
    </div>
  );
}
