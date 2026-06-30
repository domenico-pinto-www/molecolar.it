"use client";

import { useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useUniverse } from "@/store/universe";
import { api } from "@/lib/api";
import type { Bond, Topic } from "@/types/molecolar";

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Nodi raggiungibili dal nodo dato seguendo i legami (componente connessa). */
function connectedComponent(startId: string, bonds: Bond[]): string[] {
  const adj = new Map<string, string[]>();
  for (const b of bonds) {
    (adj.get(b.sourceId) ?? adj.set(b.sourceId, []).get(b.sourceId)!).push(
      b.targetId,
    );
    (adj.get(b.targetId) ?? adj.set(b.targetId, []).get(b.targetId)!).push(
      b.sourceId,
    );
  }
  const seen = new Set<string>([startId]);
  const queue = [startId];
  while (queue.length) {
    const id = queue.shift()!;
    for (const nb of adj.get(id) ?? []) {
      if (!seen.has(nb)) {
        seen.add(nb);
        queue.push(nb);
      }
    }
  }
  return [...seen];
}

type Props = {
  topic: Topic;
  selected: boolean;
  dimmed: boolean;
  onClick: (e: THREE.Event) => void;
};

export function Molecule({ topic, selected, dimmed, onClick }: Props) {
  const group = useRef<THREE.Group>(null);
  const coreMat = useRef<THREE.MeshStandardMaterial>(null);
  const halo = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  const camera = useThree((s) => s.camera);
  const setDraggingId = useUniverse((s) => s.setDraggingId);
  const setPositions = useUniverse((s) => s.setPositions);

  const baseColor = useMemo(() => new THREE.Color(topic.color), [topic.color]);
  const phase = useMemo(() => (hash(topic.id) % 628) / 100, [topic.id]);

  // Stato del trascinamento (in ref, non provoca render).
  const plane = useMemo(() => new THREE.Plane(), []);
  const grabOffset = useMemo(() => new THREE.Vector3(), []);
  const grabStart = useMemo(() => new THREE.Vector3(), []);
  const tmpN = useMemo(() => new THREE.Vector3(), []);
  const tmpHit = useMemo(() => new THREE.Vector3(), []);
  const tmpDelta = useMemo(() => new THREE.Vector3(), []);
  const dragIds = useRef<string[]>([]);
  const startPos = useRef<Map<string, THREE.Vector3>>(new Map());
  const moved = useRef(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const isDragging = useUniverse.getState().draggingId !== null;
    if (group.current) {
      // Fluttuazione sospesa durante il drag per un posizionamento preciso.
      group.current.position.y = isDragging
        ? topic.posY
        : topic.posY + Math.sin(t * 0.6 + phase) * 0.12;
    }
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + phase);
    const base = selected ? 1.8 : 1.0;
    if (coreMat.current) {
      coreMat.current.emissiveIntensity = (base + pulse * 0.9) * (dimmed ? 0.4 : 1);
    }
    if (halo.current) {
      const s = (selected ? 1.9 : 1.7) * (1 + pulse * 0.08);
      halo.current.scale.setScalar(s);
    }
  });

  function onPointerDown(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    try {
      (e.target as Element).setPointerCapture?.(e.pointerId);
    } catch {
      /* no-op */
    }
    // Piano di trascinamento perpendicolare alla camera, passante per il nodo.
    camera.getWorldDirection(tmpN);
    const here = new THREE.Vector3(topic.posX, topic.posY, topic.posZ);
    plane.setFromNormalAndCoplanarPoint(tmpN, here);
    if (!e.ray.intersectPlane(plane, tmpHit)) return;
    grabOffset.copy(here).sub(tmpHit); // scarto tra punto-mouse e centro nodo
    grabStart.copy(here);

    // Shift = muovi l'intero insieme collegato; altrimenti solo questo nodo.
    const { topics, bonds } = useUniverse.getState();
    const cluster = e.nativeEvent.shiftKey;
    dragIds.current = cluster
      ? connectedComponent(topic.id, bonds)
      : [topic.id];
    startPos.current = new Map(
      dragIds.current.map((id) => {
        const tp = topics.find((x) => x.id === id)!;
        return [id, new THREE.Vector3(tp.posX, tp.posY, tp.posZ)];
      }),
    );
    moved.current = false;
    setDraggingId(topic.id);
  }

  function onPointerMove(e: ThreeEvent<PointerEvent>) {
    if (useUniverse.getState().draggingId !== topic.id) return;
    if (!e.ray.intersectPlane(plane, tmpHit)) return;
    tmpHit.add(grabOffset); // nuova posizione del nodo afferrato
    tmpDelta.copy(tmpHit).sub(grabStart);
    if (tmpDelta.length() > 0.05) moved.current = true;
    setPositions(
      dragIds.current.map((id) => {
        const sp = startPos.current.get(id)!;
        return {
          id,
          posX: sp.x + tmpDelta.x,
          posY: sp.y + tmpDelta.y,
          posZ: sp.z + tmpDelta.z,
        };
      }),
    );
  }

  function onPointerUp(e: ThreeEvent<PointerEvent>) {
    if (useUniverse.getState().draggingId !== topic.id) return;
    try {
      (e.target as Element).releasePointerCapture?.(e.pointerId);
    } catch {
      /* no-op */
    }
    const wasMoved = moved.current;
    const ids = dragIds.current;
    setDraggingId(null);

    if (!wasMoved) {
      // Trascinamento nullo → è un click: seleziona / collega.
      onClick(e as unknown as THREE.Event);
      return;
    }
    // Persisti le nuove posizioni sul DB.
    const { topics } = useUniverse.getState();
    for (const id of ids) {
      const tp = topics.find((x) => x.id === id);
      if (tp) {
        api
          .updateTopic(id, { posX: tp.posX, posY: tp.posY, posZ: tp.posZ })
          .catch(() => {});
      }
    }
  }

  const scale = selected ? 1.25 : hovered ? 1.12 : 1;
  const opacity = dimmed ? 0.25 : 1;

  return (
    <group ref={group} position={[topic.posX, topic.posY, topic.posZ]}>
      <group scale={scale}>
        {/* Bersaglio invisibile: facilita afferrare/cliccare i nodi piccoli */}
        <mesh
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHovered(true);
            document.body.style.cursor = "grab";
          }}
          onPointerOut={() => {
            setHovered(false);
            document.body.style.cursor = "auto";
          }}
        >
          <sphereGeometry args={[0.7, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Guscio translucido — vetro/gel colorato */}
        <mesh>
          <sphereGeometry args={[0.28, 32, 32]} />
          <meshPhysicalMaterial
            color={baseColor}
            transmission={1}
            thickness={0.9}
            roughness={0.08}
            ior={1.35}
            attenuationColor={baseColor}
            attenuationDistance={0.5}
            clearcoat={1}
            clearcoatRoughness={0.25}
            transparent
            opacity={opacity}
            depthWrite={false}
          />
        </mesh>

        {/* Nucleo interno luminoso che traspare dal vetro */}
        <mesh>
          <sphereGeometry args={[0.13, 20, 20]} />
          <meshStandardMaterial
            ref={coreMat}
            color={"#ffffff"}
            emissive={baseColor}
            emissiveIntensity={1}
            toneMapped={false}
            transparent
            opacity={opacity}
          />
        </mesh>

        {/* Alone / soma luminoso translucido */}
        <mesh ref={halo} scale={selected ? 1.9 : 1.7}>
          <sphereGeometry args={[0.28, 20, 20]} />
          <meshBasicMaterial
            color={baseColor}
            transparent
            opacity={(selected ? 0.18 : 0.09) * (dimmed ? 0.3 : 1)}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </mesh>
      </group>

      {/* Etichetta — sempre visibile, dimensione costante sullo schermo */}
      <Html
        center
        position={[0, 0.55, 0]}
        zIndexRange={[10, 0]}
        style={{ pointerEvents: "none" }}
        className="select-none"
      >
        <span
          className={`whitespace-nowrap rounded-md px-2 py-0.5 text-[17px] font-semibold tracking-tight transition ${
            hovered || selected
              ? "border border-white/15 bg-slate-950/85 text-white"
              : "text-slate-100"
          }`}
          style={{
            opacity: dimmed ? 0.35 : 1,
            textShadow: "0 0 8px rgba(0,0,0,0.95), 0 1px 2px rgba(0,0,0,0.95)",
          }}
        >
          {topic.title}
        </span>
      </Html>
    </group>
  );
}
