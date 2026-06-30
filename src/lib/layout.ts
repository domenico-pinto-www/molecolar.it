import type { Bond, Topic } from "@/types/molecolar";

export type PositionUpdate = {
  id: string;
  posX: number;
  posY: number;
  posZ: number;
};

/**
 * Ripiegamento "proteico": layout force-directed 3D che porta la struttura a
 * - distanze costanti tra molecole legate (lunghezza di legame del backbone),
 * - assenza di sovrapposizioni (repulsione),
 * - forma compatta e globulare (compattamento verso il centro).
 *
 * Calcolo sincrono e deterministico-abbastanza: per le dimensioni tipiche
 * (decine/poche centinaia di nodi) è istantaneo.
 */
export function foldLayout(topics: Topic[], bonds: Bond[]): PositionUpdate[] {
  const n = topics.length;
  if (n === 0) return [];

  const idx = new Map(topics.map((t, i) => [t.id, i]));
  const pos = topics.map((t) => ({ x: t.posX, y: t.posY, z: t.posZ }));
  const vel = pos.map(() => ({ x: 0, y: 0, z: 0 }));
  const edges = bonds
    .map((b) => [idx.get(b.sourceId), idx.get(b.targetId)] as const)
    .filter(([a, c]) => a !== undefined && c !== undefined) as [
    number,
    number,
  ][];

  // Parametri del modello.
  const REST = 2.4; // lunghezza di legame
  const ITER = 360;
  const K_SPRING = 0.22; // rigidità dei legami
  const K_REP = 9; // repulsione tra nodi (volume)
  const K_CENTER = 0.05; // compattamento globulare
  const DAMP = 0.86;
  const MAX_STEP = 0.6;

  // Se i nodi partono tutti sovrapposti, sparpaglia un minimo.
  for (let i = 0; i < n; i++) {
    pos[i].x += (Math.random() - 0.5) * 0.01;
    pos[i].y += (Math.random() - 0.5) * 0.01;
    pos[i].z += (Math.random() - 0.5) * 0.01;
  }

  const force = pos.map(() => ({ x: 0, y: 0, z: 0 }));

  for (let it = 0; it < ITER; it++) {
    for (let i = 0; i < n; i++) {
      force[i].x = 0;
      force[i].y = 0;
      force[i].z = 0;
    }

    // Repulsione tra tutte le coppie (~1/d^2).
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let dx = pos[i].x - pos[j].x;
        const dy = pos[i].y - pos[j].y;
        const dz = pos[i].z - pos[j].z;
        let d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < 1e-3) {
          d2 = 1e-3;
          dx = Math.random() * 0.01;
        }
        const d = Math.sqrt(d2);
        const f = K_REP / d2;
        const ux = dx / d;
        const uy = dy / d;
        const uz = dz / d;
        force[i].x += ux * f;
        force[i].y += uy * f;
        force[i].z += uz * f;
        force[j].x -= ux * f;
        force[j].y -= uy * f;
        force[j].z -= uz * f;
      }
    }

    // Molle sui legami verso la lunghezza di riposo.
    for (const [a, c] of edges) {
      const dx = pos[c].x - pos[a].x;
      const dy = pos[c].y - pos[a].y;
      const dz = pos[c].z - pos[a].z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
      const f = (d - REST) * K_SPRING;
      const ux = dx / d;
      const uy = dy / d;
      const uz = dz / d;
      force[a].x += ux * f;
      force[a].y += uy * f;
      force[a].z += uz * f;
      force[c].x -= ux * f;
      force[c].y -= uy * f;
      force[c].z -= uz * f;
    }

    // Compattamento verso il baricentro (ripiegamento globulare).
    let cx = 0;
    let cy = 0;
    let cz = 0;
    for (const p of pos) {
      cx += p.x;
      cy += p.y;
      cz += p.z;
    }
    cx /= n;
    cy /= n;
    cz /= n;
    for (let i = 0; i < n; i++) {
      force[i].x += (cx - pos[i].x) * K_CENTER;
      force[i].y += (cy - pos[i].y) * K_CENTER;
      force[i].z += (cz - pos[i].z) * K_CENTER;
    }

    // Integrazione con smorzamento e passo limitato.
    for (let i = 0; i < n; i++) {
      vel[i].x = (vel[i].x + force[i].x) * DAMP;
      vel[i].y = (vel[i].y + force[i].y) * DAMP;
      vel[i].z = (vel[i].z + force[i].z) * DAMP;
      pos[i].x += clamp(vel[i].x, MAX_STEP);
      pos[i].y += clamp(vel[i].y, MAX_STEP);
      pos[i].z += clamp(vel[i].z, MAX_STEP);
    }
  }

  // Ricentra la struttura sull'origine.
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const p of pos) {
    cx += p.x;
    cy += p.y;
    cz += p.z;
  }
  cx /= n;
  cy /= n;
  cz /= n;

  return topics.map((t, i) => ({
    id: t.id,
    posX: round(pos[i].x - cx),
    posY: round(pos[i].y - cy),
    posZ: round(pos[i].z - cz),
  }));
}

function clamp(v: number, max: number) {
  return v > max ? max : v < -max ? -max : v;
}

function round(v: number) {
  return Math.round(v * 1000) / 1000;
}
