"use client";

import { useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { useUniverse } from "@/store/universe";
import { addMolecule, foldStructure } from "@/lib/molecule-actions";
import type { Bond, ProjectSummary, Topic } from "@/types/molecolar";
import { UniverseScene } from "./scene/UniverseScene";
import { SidePanel } from "./SidePanel";

export function Universe({
  project,
  initialTopics,
  initialBonds,
}: {
  project: ProjectSummary;
  initialTopics: Topic[];
  initialBonds: Bond[];
}) {
  const init = useUniverse((s) => s.init);
  const select = useUniverse((s) => s.select);
  const requestFit = useUniverse((s) => s.requestFit);
  const topicsCount = useUniverse((s) => s.topics.length);

  useEffect(() => {
    init(project.id, initialTopics, initialBonds);
  }, [project.id, initialTopics, initialBonds, init]);

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ position: [0, 6, 28], fov: 55 }}
        onPointerMissed={() => select(null)}
        dpr={[1, 2]}
      >
        <UniverseScene />
      </Canvas>

      {/* Stato vuoto */}
      {topicsCount === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="pointer-events-auto text-center">
            <p className="text-lg text-slate-300">L&apos;universo è vuoto.</p>
            <p className="mt-1 text-sm text-slate-500">
              Crea la prima molecola per iniziare a disegnare la rete.
            </p>
            <button
              onClick={() => addMolecule()}
              className="mt-4 rounded-lg border border-cyan-400/30 bg-cyan-500/15 px-4 py-2 text-sm font-medium text-cyan-200 transition hover:bg-cyan-500/25"
            >
              + Crea molecola
            </button>
          </div>
        </div>
      )}

      {/* Controlli vista */}
      {topicsCount > 0 && (
        <div className="absolute bottom-4 left-4 flex items-center gap-2">
          <button
            onClick={() => requestFit()}
            title="Inquadra tutte le molecole"
            className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-slate-300 backdrop-blur transition hover:border-cyan-400/30 hover:text-cyan-200"
          >
            <span aria-hidden>⤢</span>
            Ricentra
          </button>
          {topicsCount > 1 && (
            <button
              onClick={() => foldStructure()}
              title="Ripiega in una struttura compatta tipo proteica"
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/50 px-3 py-2 text-sm text-slate-300 backdrop-blur transition hover:border-cyan-400/30 hover:text-cyan-200"
            >
              <span aria-hidden>🧬</span>
              Ripiega
            </button>
          )}
        </div>
      )}

      <SidePanel />
    </div>
  );
}
