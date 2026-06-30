import type { Attachment, Bond, Topic } from "@/types/molecolar";

async function json<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error ?? `Errore ${res.status}`);
  }
  return res.json();
}

export const api = {
  createTopic: (input: {
    projectId: string;
    title: string;
    posX?: number;
    posY?: number;
    posZ?: number;
    color?: string;
    bondTo?: string;
  }) =>
    fetch("/api/topics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }).then((r) => json<{ topic: Topic }>(r)),

  updateTopic: (id: string, patch: Partial<Topic>) =>
    fetch(`/api/topics/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    }).then((r) => json<{ topic: Topic }>(r)),

  deleteTopic: (id: string) =>
    fetch(`/api/topics/${id}`, { method: "DELETE" }).then((r) =>
      json<{ ok: true }>(r),
    ),

  savePositions: (
    positions: { id: string; posX: number; posY: number; posZ: number }[],
  ) =>
    fetch("/api/topics/positions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ positions }),
    }).then((r) => json<{ ok: true; count: number }>(r)),

  createBond: (sourceId: string, targetId: string) =>
    fetch("/api/bonds", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId, targetId }),
    }).then((r) => json<{ bond: Bond }>(r)),

  deleteBond: (id: string) =>
    fetch(`/api/bonds?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).then((r) => json<{ ok: true }>(r)),

  uploadAttachment: (topicId: string, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return fetch(`/api/topics/${topicId}/attachments`, {
      method: "POST",
      body: form,
    }).then((r) => json<{ attachment: Attachment }>(r));
  },

  deleteAttachment: (id: string) =>
    fetch(`/api/attachments/${id}`, { method: "DELETE" }).then((r) =>
      json<{ ok: true }>(r),
    ),
};
