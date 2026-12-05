import { useState } from "react";
import { ChevronLeft, Home, LayoutDashboard, PlusCircle, User, Wallet } from "lucide-react";
import { useMotionPrefs } from "../utils/motion";

const NAV_ITEMS = [
  { id: "home", label: "Home", icon: Home },
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "categorize", label: "Categorize & Pay", icon: PlusCircle },
  { id: "budgets", label: "Budgets & Goals", icon: Wallet },
  { id: "profile", label: "Profile & Settings", icon: User },
];

const STORAGE_KEY = "sideMenuCollapsed";

export default function SideMenu({ activePage, onSelect }) {
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "true";
    } catch {
      return false;
    }
  });
  const { prefersReducedMotion } = useMotionPrefs();

  function toggleCollapsed() {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  return (
    <aside
      aria-label="Side navigation"
      className={`shrink-0 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-2.5 shadow-xs self-start md:sticky md:top-6 ${
        collapsed ? "md:w-[68px]" : "w-full md:w-[232px]"
      }`}
    >
      <div className={`flex items-center ${collapsed ? "justify-center" : "justify-between"} mb-2 px-1`}>
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider text-slate-400 transition-opacity duration-200 motion-reduce:transition-none ${
            collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
          }`}
        >
          Menu
        </span>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? "Expand side menu" : "Collapse side menu"}
          title={collapsed ? "Expand side menu" : "Collapse side menu"}
          className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 cursor-pointer"
        >
          <ChevronLeft
            style={{ transform: collapsed ? "rotate(180deg)" : "rotate(0deg)" }}
            className={`w-4 h-4 ${
              prefersReducedMotion
                ? ""
                : "transition-transform duration-200 ease-out motion-reduce:transition-none"
            }`}
          />
        </button>
      </div>

      <ul className="flex flex-row md:flex-col gap-1 overflow-x-auto md:overflow-visible">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <li key={id} className="shrink-0 md:shrink">
              <button
                type="button"
                onClick={() => onSelect(id)}
                title={label}
                aria-current={isActive ? "page" : undefined}
                className={`w-full flex items-center ${
                  collapsed ? "justify-center px-2" : "gap-2.5 px-3"
                } py-2 rounded-xl text-xs font-medium cursor-pointer transition-[transform,opacity] duration-150 motion-reduce:transition-none ${
                  prefersReducedMotion ? "" : "active:scale-95"
                } ${
                  isActive
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800/80"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span
                  className={`truncate transition-opacity duration-200 motion-reduce:transition-none ${
                    collapsed ? "opacity-0 w-0 overflow-hidden" : "opacity-100"
                  }`}
                >
                  {label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
