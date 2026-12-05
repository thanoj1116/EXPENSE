import { useState } from "react";
import { AlertTriangle, Check, Save, Trash2, User } from "lucide-react";
import { formatINR } from "../utils/format";
import { triggerHaptic } from "../utils/motion";

const PROFILE_STORAGE_KEY = "paisePilotProfile";

const DEFAULT_PROFILE = {
  name: "",
  role: "",
  city: "",
  monthlyBudget: "",
  note: "INR (₹)",
};

function loadProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export default function ProfileSettingsPage({ onAccountDeleted }) {
  const [profile, setProfile] = useState(loadProfile);
  const [saved, setSaved] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  function updateField(key, value) {
    setSaved(false);
    setProfile((prev) => ({ ...prev, [key]: value }));
  }

  function handleSave(e) {
    e.preventDefault();
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage errors
    }
    triggerHaptic(12);
    setSaved(true);
  }

  function handleConfirmDelete() {
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    triggerHaptic(12);
    setProfile(DEFAULT_PROFILE);
    setConfirmDelete(false);
    setSaved(false);
    onAccountDeleted?.();
  }

  const displayName = profile.name.trim() || "Guest User";
  const displayMeta = [profile.role.trim(), profile.city.trim()].filter(Boolean).join(" · ");

  return (
    <div className="max-w-2xl flex flex-col gap-5">
      {/* Compact Profile Summary */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-full bg-indigo-600/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center shrink-0">
            <User className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
              {displayName}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {displayMeta || "Personal INR Ledger"}
            </p>
          </div>
        </div>

        {Number(profile.monthlyBudget) > 0 && (
          <div className="text-right shrink-0">
            <p className="text-[11px] text-slate-400">Target Limit</p>
            <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100">
              {formatINR(profile.monthlyBudget)}
            </p>
          </div>
        )}
      </section>

      {/* Editable Profile & Preferences */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#111827] p-5 shadow-xs flex flex-col gap-4"
      >
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Profile &amp; Settings
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Name</span>
            <input
              type="text"
              placeholder="Your name"
              value={profile.name}
              onChange={(e) => updateField("name", e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Role / Occupation</span>
            <input
              type="text"
              placeholder="Student, Engineer, Designer..."
              value={profile.role}
              onChange={(e) => updateField("role", e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>City / Region</span>
            <input
              type="text"
              placeholder="Bengaluru, Mumbai..."
              value={profile.city}
              onChange={(e) => updateField("city", e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>

          <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
            <span>Monthly Budget Limit (₹)</span>
            <input
              type="number"
              min="0"
              step="1"
              placeholder="25000"
              value={profile.monthlyBudget}
              onChange={(e) => updateField("monthlyBudget", e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </label>
        </div>

        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          <span>Preferred Currency / Note</span>
          <input
            type="text"
            placeholder="INR (₹)"
            value={profile.note}
            onChange={(e) => updateField("note", e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B0F19] text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </label>

        <div className="flex items-center gap-3 pt-1">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save Profile
          </button>

          {saved && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" />
              Saved locally
            </span>
          )}
        </div>
      </form>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-rose-300/70 dark:border-rose-900/70 bg-rose-50/70 dark:bg-rose-950/20 p-5 shadow-xs">
        <div className="flex items-center gap-2 text-rose-700 dark:text-rose-400 text-sm font-semibold">
          <AlertTriangle className="w-4 h-4" />
          Danger Zone
        </div>
        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
          Delete your saved local profile and reset your session preferences.
        </p>

        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-rose-400/70 dark:border-rose-800 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete Account
          </button>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Confirm Delete Account
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="inline-flex items-center rounded-xl border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
