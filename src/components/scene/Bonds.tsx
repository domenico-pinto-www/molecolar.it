"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import type { Bond, Topic } from "@/types/molecolar";

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function Bonds({
  topics,
  bonds,
  selectedId,
}: {
  topics: Topic[];
  bonds: Bond[];
  selectedId: string | null;
}) {
  const byId = useMemo(() => {
    const m = new Map<string, Topic>();
    for (const t of topics) m.set(t.id, t);
    return m;
  }, [topics]);

  return (
    <>
      {bonds.map((b) => {
        const a = byId.get(b.sourceId);
        const c = byId.get(b.targetId);
        if (!a || !c) return null;
        const active = selectedId === b.sourceId || selectedId === b.targetId;
        return (
          <Synapse
            key={b.id}
            id={b.id}
            from={[a.posX, a.posY, a.posZ]}
            to={[c.posX, c.posY, c.posZ]}
            active={active}
          />
        );
      })}
    </>
  );
}

// Segmenti dell'impulso: pochissimi, per un effetto minimo (sottile come la linea).
const TRAIL = 3;
// Frazione del ciclo in cui l'impulso è in viaggio; il resto è "pausa refrattaria".
const TRAVEL_FRAC = 0.3;

function Synapse({
  id,
  from,
  to,
  active,
}: {
  id: string;
  from: [number, number, number];
  to: [number, number, number];
  active: boolean;
}) {
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  const start = useMemo(() => new THREE.Vector3(...from), [from]);
  const end = useMemo(() => new THREE.Vector3(...to), [to]);

  const seed = useMemo(() => (hash(id) % 1000) / 1000, [id]);
  // Periodo tra una scarica e l'altra (s), diverso per ogni sinapsi.
  const period = useMemo(() => 2.4 + ((hash(id) >> 5) % 100) / 28, [id]);

  useFrame((state) => {
    const cyc = (state.clock.elapsedTime / period + seed) % 1;
    const firing = cyc < TRAVEL_FRAC;
    const head = firing ? cyc / TRAVEL_FRAC : -1; // 0 -> 1 durante la scarica

    for (let i = 0; i < TRAIL; i++) {
      const mesh = meshes.current[i];
      if (!mesh) continue;
      const t = head - i * 0.025; // segmenti appena dietro la testa
      if (!firing || t < 0 || t > 1) {
        mesh.visible = false;
        continue;
      }
      mesh.visible = true;
      tmp.lerpVectors(start, end, t);
      mesh.position.copy(tmp);

      // Dissolvenza dolce agli estremi; coda minima.
      const tail = 1 - i / TRAIL;
      const edge = Math.min(1, Math.sin(head * Math.PI) * 1.6);
      const m = mesh.material as THREE.MeshBasicMaterial;
      m.opacity = tail * edge * (active ? 0.95 : 0.7);
      // Sottile come la linea: raggio molto piccolo.
      mesh.scale.setScalar((active ? 0.05 : 0.04) * tail + 0.012);
    }
  });

  return (
    <group>
      <Line
        points={[from, to]}
        color={active ? "#7dd3fc" : "#264a5c"}
        lineWidth={active ? 1.2 : 0.7}
        transparent
        opacity={active ? 0.7 : 0.25}
      />
      {Array.from({ length: TRAIL }).map((_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            meshes.current[i] = el;
          }}
          visible={false}
        >
          <sphereGeometry args={[1, 10, 10]} />
          <meshBasicMaterial
            // Testa bianca incandescente, coda azzurra: come una scarica.
            color={i === 0 ? "#f0fbff" : "#7dd3fc"}
            transparent
            opacity={0}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}
