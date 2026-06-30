"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Stars, OrbitControls, Environment, Lightformer } from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";
import { useUniverse } from "@/store/universe";
import { api } from "@/lib/api";
import { Molecule } from "./Molecule";
import { Bonds } from "./Bonds";

export function UniverseScene() {
  const topics = useUniverse((s) => s.topics);
  const bonds = useUniverse((s) => s.bonds);
  const selectedId = useUniverse((s) => s.selectedId);
  const linkingFrom = useUniverse((s) => s.linkingFrom);
  const draggingId = useUniverse((s) => s.draggingId);
  const select = useUniverse((s) => s.select);
  const addBond = useUniverse((s) => s.addBond);
  const setLinkingFrom = useUniverse((s) => s.setLinkingFrom);

  async function handleMoleculeClick(topicId: string) {
    // Modalità collegamento: crea un bond tra le due molecole.
    if (linkingFrom && linkingFrom !== topicId) {
      const source = linkingFrom;
      setLinkingFrom(null);
      try {
        const { bond } = await api.createBond(source, topicId);
        addBond(bond);
      } catch {
        /* duplicato o errore: ignora */
      }
      select(topicId);
      return;
    }
    select(topicId);
  }

  return (
    <>
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#000000", 30, 90]} />

      <ambientLight intensity={0.25} />
      <pointLight position={[15, 20, 15]} intensity={90} distance={140} />
      <pointLight position={[-20, -10, -20]} intensity={50} color="#3b82f6" distance={140} />

      <Stars radius={140} depth={70} count={3500} factor={3} saturation={0} fade speed={0.4} />

      {/* Environment in-memory: riflessi colorati sul vetro translucido */}
      <Environment resolution={128} frames={1}>
        <Lightformer intensity={2.2} color="#38bdf8" position={[10, 8, 10]} scale={12} />
        <Lightformer intensity={1.6} color="#a78bfa" position={[-12, -6, -8]} scale={12} />
        <Lightformer intensity={1.2} color="#ffffff" position={[0, 12, -12]} scale={9} />
        <Lightformer intensity={1} color="#22d3ee" position={[-8, 2, 12]} scale={8} />
      </Environment>

      <Bonds topics={topics} bonds={bonds} selectedId={selectedId} />

      {topics.map((t) => (
        <Molecule
          key={t.id}
          topic={t}
          selected={selectedId === t.id || linkingFrom === t.id}
          dimmed={!!linkingFrom && linkingFrom !== t.id}
          onClick={() => handleMoleculeClick(t.id)}
        />
      ))}

      <OrbitControls
        makeDefault
        enabled={draggingId === null}
        enablePan
        enableDamping
        dampingFactor={0.08}
        maxDistance={90}
        minDistance={6}
      />
      <CameraRig />

      {/* Glow neurale + vignettatura per profondità cinematografica. */}
      <EffectComposer>
        <Bloom
          intensity={1.25}
          luminanceThreshold={0.12}
          luminanceSmoothing={0.55}
          mipmapBlur
          radius={0.75}
        />
        <Vignette eskil={false} offset={0.25} darkness={0.85} />
      </EffectComposer>
    </>
  );
}

/** Inquadra tutte le molecole quando viene richiesto un "fit" (Ricentra). */
function CameraRig() {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as
    | { target: THREE.Vector3; update: () => void }
    | null;
  const fitTick = useUniverse((s) => s.fitTick);
  const goal = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);

  useEffect(() => {
    if (fitTick === 0 || !controls) return;
    const topics = useUniverse.getState().topics;
    if (!topics.length) return;

    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    for (const t of topics) box.expandByPoint(v.set(t.posX, t.posY, t.posZ));
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const center = sphere.center;
    const radius = Math.max(sphere.radius, 3);

    const persp = camera as THREE.PerspectiveCamera;
    const fov = (persp.fov * Math.PI) / 180;
    const dist = radius / Math.sin(fov / 2) + 2;

    const dir = camera.position.clone().sub(controls.target);
    if (dir.lengthSq() === 0) dir.set(0, 0.25, 1);
    dir.normalize();

    goal.current = {
      pos: center.clone().add(dir.multiplyScalar(dist)),
      look: center.clone(),
    };
  }, [fitTick, controls, camera]);

  useFrame(() => {
    if (!goal.current || !controls) return;
    camera.position.lerp(goal.current.pos, 0.12);
    controls.target.lerp(goal.current.look, 0.12);
    controls.update();
    if (camera.position.distanceTo(goal.current.pos) < 0.05) {
      goal.current = null;
    }
  });

  return null;
}
