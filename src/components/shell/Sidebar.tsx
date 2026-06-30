"use client";

import { useState } from "react";

type Item = {
  key: string;
  label: string;
  icon: string;
  soon?: boolean;
};

const ITEMS: Item[] = [
  { key: "universe", label: "Universo", icon: "◎" },
  { key: "projects", label: "Progetti", icon: "✦", soon: true },
  { key: "attachments", label: "Allegati", icon: "❏", soon: true },
  { key: "search", label: "Cerca", icon: "⌕", soon: true },
  { key: "settings", label: "Impostazioni", icon: "⚙", soon: true },
];

export function Sidebar() {
  const [active, setActive] = useState("universe");

  return (
    <aside className="z-30 flex w-56 shrink-0 flex-col border-r border-white/10 bg-gradient-to-b from-[#0a0a11] to-[#050507] backdrop-blur-xl">
      <nav className="flex-1 space-y-1 p-3">
        <p className="px-3 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-[0.25em] text-slate-600">
          Menu
        </p>
        {ITEMS.map((item) => {
          const isActive = active === item.key;
          return (
            <button
              key={item.key}
              onClick={() => !item.soon && setActive(item.key)}
              disabled={item.soon}
              className={`group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                isActive
                  ? "bg-gradient-to-r from-cyan-500/15 to-transparent text-cyan-100 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.15)]"
                  : item.soon
                    ? "cursor-not-allowed text-slate-600"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-slate-200"
              }`}
            >
              {isActive && (
                <span className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-cyan-400 shadow-[0_0_8px_1px_rgba(56,189,248,0.8)]" />
              )}
              <span
                className={`text-base ${isActive ? "text-cyan-300" : ""}`}
                aria-hidden
              >
                {item.icon}
              </span>
              <span className="flex-1 text-left">{item.label}</span>
              {item.soon && (
                <span className="rounded bg-white/[0.04] px-1.5 py-0.5 text-[9px] uppercase tracking-wider text-slate-600">
                  presto
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-white/5 p-3">
        <div className="rounded-lg border border-white/5 bg-white/[0.02] p-3">
          <p className="text-[11px] text-slate-500">
            Aggiungi molecole e collegale per disegnare la rete dei tuoi progetti.
          </p>
        </div>
      </div>
    </aside>
  );
}
