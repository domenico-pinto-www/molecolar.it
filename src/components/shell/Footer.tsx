export function Footer() {
  return (
    <footer className="z-30 flex h-8 shrink-0 items-center justify-between border-t border-white/10 bg-[#060608]/95 px-4 text-[11px] text-slate-600 backdrop-blur">
      <span>Molecolar · rete neurale dei tuoi progetti</span>
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500/80 shadow-[0_0_6px_1px_rgba(16,185,129,0.7)]" />
        <span>online</span>
      </div>
    </footer>
  );
}
