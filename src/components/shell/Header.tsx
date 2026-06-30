"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { useUniverse } from "@/store/universe";
import { addMolecule } from "@/lib/molecule-actions";

export function Header({
  userName,
  projectTitle,
}: {
  userName: string | null;
  projectTitle: string;
}) {
  const topicsCount = useUniverse((s) => s.topics.length);
  const [busy, setBusy] = useState(false);

  async function onAdd() {
    setBusy(true);
    try {
      await addMolecule();
    } finally {
      setBusy(false);
    }
  }

  return (
    <header className="relative z-30 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-gradient-to-b from-[#0c0c14] to-[#050507] px-4 backdrop-blur-xl">
      {/* accento luminoso sotto l'header */}
      <span className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-cyan-400/40 to-transparent" />
      <div className="flex items-center gap-3">
        <span className="relative flex h-5 w-5 items-center justify-center">
          <span className="absolute h-2.5 w-2.5 rounded-full bg-cyan-400 shadow-[0_0_14px_3px_rgba(56,189,248,0.9)]" />
          <span className="absolute h-5 w-5 rounded-full border border-cyan-400/30" />
        </span>
        <span className="bg-gradient-to-r from-white to-slate-400 bg-clip-text text-sm font-semibold tracking-[0.22em] text-transparent">
          MOLECOLAR
        </span>
        <span className="h-4 w-px bg-white/10" />
        <span className="text-sm text-slate-300">{projectTitle}</span>
        <span className="text-xs text-slate-600">
          {topicsCount} molecol{topicsCount === 1 ? "a" : "e"}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={onAdd}
          disabled={busy}
          className="rounded-lg border border-cyan-400/30 bg-gradient-to-b from-cyan-500/25 to-cyan-500/10 px-3.5 py-1.5 text-sm font-medium text-cyan-100 shadow-[0_0_20px_-6px_rgba(56,189,248,0.7)] transition hover:from-cyan-400/30 hover:to-cyan-500/15 disabled:opacity-50"
        >
          + Molecola
        </button>
        {userName && (
          <span className="hidden text-sm text-slate-500 sm:inline">
            {userName}
          </span>
        )}
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className="rounded-lg border border-white/10 bg-white/[0.03] px-3 py-1.5 text-sm text-slate-400 transition hover:text-slate-200"
        >
          Esci
        </button>
      </div>
    </header>
  );
}
