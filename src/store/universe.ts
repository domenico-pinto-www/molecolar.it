import { create } from "zustand";
import type { Attachment, Bond, Topic } from "@/types/molecolar";

type UniverseState = {
  projectId: string | null;
  topics: Topic[];
  bonds: Bond[];
  selectedId: string | null;
  /** Modalità "collega": id della molecola sorgente in attesa di un target. */
  linkingFrom: string | null;
  /** Id della molecola attualmente trascinata (per disabilitare l'orbita). */
  draggingId: string | null;
  /** Contatore: incrementarlo richiede alla camera di inquadrare tutto. */
  fitTick: number;

  init: (projectId: string, topics: Topic[], bonds: Bond[]) => void;
  select: (id: string | null) => void;
  setLinkingFrom: (id: string | null) => void;
  setDraggingId: (id: string | null) => void;
  requestFit: () => void;

  addTopic: (topic: Topic) => void;
  patchTopic: (id: string, patch: Partial<Topic>) => void;
  setPositions: (
    updates: { id: string; posX: number; posY: number; posZ: number }[],
  ) => void;
  removeTopic: (id: string) => void;

  addBond: (bond: Bond) => void;
  removeBond: (id: string) => void;

  addAttachment: (topicId: string, attachment: Attachment) => void;
  removeAttachment: (topicId: string, attachmentId: string) => void;
};

export const useUniverse = create<UniverseState>((set) => ({
  projectId: null,
  topics: [],
  bonds: [],
  selectedId: null,
  linkingFrom: null,
  draggingId: null,
  fitTick: 0,

  init: (projectId, topics, bonds) =>
    set({ projectId, topics, bonds, selectedId: null, linkingFrom: null }),

  select: (id) => set({ selectedId: id }),
  setLinkingFrom: (id) => set({ linkingFrom: id }),
  setDraggingId: (id) => set({ draggingId: id }),
  requestFit: () => set((s) => ({ fitTick: s.fitTick + 1 })),

  addTopic: (topic) => set((s) => ({ topics: [...s.topics, topic] })),
  patchTopic: (id, patch) =>
    set((s) => ({
      topics: s.topics.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    })),
  setPositions: (updates) =>
    set((s) => {
      const map = new Map(updates.map((u) => [u.id, u]));
      return {
        topics: s.topics.map((t) => {
          const u = map.get(t.id);
          return u ? { ...t, posX: u.posX, posY: u.posY, posZ: u.posZ } : t;
        }),
      };
    }),
  removeTopic: (id) =>
    set((s) => ({
      topics: s.topics.filter((t) => t.id !== id),
      bonds: s.bonds.filter((b) => b.sourceId !== id && b.targetId !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
    })),

  addBond: (bond) => set((s) => ({ bonds: [...s.bonds, bond] })),
  removeBond: (id) =>
    set((s) => ({ bonds: s.bonds.filter((b) => b.id !== id) })),

  addAttachment: (topicId, attachment) =>
    set((s) => ({
      topics: s.topics.map((t) =>
        t.id === topicId
          ? { ...t, attachments: [...t.attachments, attachment] }
          : t,
      ),
    })),
  removeAttachment: (topicId, attachmentId) =>
    set((s) => ({
      topics: s.topics.map((t) =>
        t.id === topicId
          ? {
              ...t,
              attachments: t.attachments.filter((a) => a.id !== attachmentId),
            }
          : t,
      ),
    })),
}));
