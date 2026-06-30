"use client";

import { useRef, useState } from "react";
import { useUniverse } from "@/store/universe";
import { api } from "@/lib/api";
import type { Topic } from "@/types/molecolar";

const PALETTE = [
  "#6ee7ff",
  "#a78bfa",
  "#f472b6",
  "#34d399",
  "#fbbf24",
  "#fb7185",
];

export function SidePanel() {
  const selectedId = useUniverse((s) => s.selectedId);
  const topic = useUniverse((s) =>
    s.topics.find((t) => t.id === s.selectedId),
  );
  const open = !!selectedId && !!topic;

  return (
    <aside
      className={`absolute right-0 top-0 z-20 flex h-full w-[min(420px,90vw)] flex-col border-l border-white/10 bg-gradient-to-b from-[#0b0b13]/90 to-[#050507]/95 shadow-[-20px_0_60px_-20px_rgba(0,0,0,0.9)] backdrop-blur-2xl transition-transform duration-300 ${
        open ? "translate-x-0" : "translate-x-full"
      }`}
    >
      {/* key={topic.id} reinizializza lo stato dell'editor a ogni selezione */}
      {topic && <TopicEditor key={topic.id} topic={topic} />}
    </aside>
  );
}

function TopicEditor({ topic }: { topic: Topic }) {
  const select = useUniverse((s) => s.select);
  const patchTopic = useUniverse((s) => s.patchTopic);
  const removeTopic = useUniverse((s) => s.removeTopic);
  const linkingFrom = useUniverse((s) => s.linkingFrom);
  const setLinkingFrom = useUniverse((s) => s.setLinkingFrom);
  const addAttachment = useUniverse((s) => s.addAttachment);
  const removeAttachment = useUniverse((s) => s.removeAttachment);

  const [title, setTitle] = useState(topic.title);
  const [content, setContent] = useState(topic.content);
  const [uploading, setUploading] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function scheduleSave(patch: { title?: string; content?: string }) {
    patchTopic(topic.id, patch);
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      api.updateTopic(topic.id, patch).catch(() => {});
    }, 500);
  }

  async function setColor(color: string) {
    patchTopic(topic.id, { color });
    await api.updateTopic(topic.id, { color }).catch(() => {});
  }

  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { attachment } = await api.uploadAttachment(topic.id, file);
      addAttachment(topic.id, attachment);
    } catch {
      /* ignora */
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function onDeleteAttachment(id: string) {
    removeAttachment(topic.id, id);
    await api.deleteAttachment(id).catch(() => {});
  }

  async function onDeleteTopic() {
    if (!confirm(`Eliminare la molecola "${topic.title}"?`)) return;
    const id = topic.id;
    removeTopic(id);
    await api.deleteTopic(id).catch(() => {});
  }

  const isLinking = linkingFrom === topic.id;

  return (
    <>
      <header className="flex items-center justify-between gap-3 border-b border-white/10 p-4">
        <div className="flex items-center gap-2.5">
          <span
            className="h-3 w-3 rounded-full"
            style={{
              backgroundColor: topic.color,
              boxShadow: `0 0 12px 2px ${topic.color}`,
            }}
          />
          <span className="text-xs uppercase tracking-[0.25em] text-slate-500">
            molecola
          </span>
        </div>
        <button
          onClick={() => select(null)}
          className="rounded-md px-2 py-1 text-slate-500 transition hover:bg-white/5 hover:text-slate-200"
          aria-label="Chiudi"
        >
          ✕
        </button>
      </header>

      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <input
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            scheduleSave({ title: e.target.value });
          }}
          placeholder="Titolo argomento"
          className="w-full rounded-lg border border-transparent bg-transparent text-lg font-semibold text-slate-100 outline-none transition focus:border-white/10 focus:bg-white/[0.03] focus:px-2"
        />

        {/* Colore */}
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-500">
            Colore
          </label>
          <div className="flex gap-2">
            {PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`h-7 w-7 rounded-full border-2 transition ${
                  topic.color.toLowerCase() === c.toLowerCase()
                    ? "border-white"
                    : "border-transparent"
                }`}
                style={{ backgroundColor: c }}
                aria-label={`Colore ${c}`}
              />
            ))}
          </div>
        </div>

        {/* Contenuto */}
        <div>
          <label className="mb-2 block text-xs font-medium text-slate-500">
            Note
          </label>
          <textarea
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              scheduleSave({ content: e.target.value });
            }}
            placeholder="Scrivi qui idee, link, dettagli…"
            rows={8}
            className="w-full resize-y rounded-lg border border-white/10 bg-slate-950/60 p-3 text-sm leading-relaxed text-slate-200 outline-none transition focus:border-cyan-400/40"
          />
        </div>

        {/* Allegati */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-500">
              Allegati
            </label>
            <button
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              className="text-xs text-cyan-400 transition hover:text-cyan-300 disabled:opacity-50"
            >
              {uploading ? "Caricamento…" : "+ Aggiungi"}
            </button>
            <input
              ref={fileInput}
              type="file"
              className="hidden"
              onChange={onUpload}
            />
          </div>
          <ul className="space-y-1.5">
            {topic.attachments.length === 0 && (
              <li className="text-xs text-slate-600">Nessun allegato.</li>
            )}
            {topic.attachments.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2"
              >
                <a
                  href={a.url}
                  target="_blank"
                  rel="noreferrer"
                  className="min-w-0 flex-1 truncate text-sm text-slate-300 hover:text-cyan-300"
                >
                  {a.filename}
                </a>
                <span className="shrink-0 text-[11px] text-slate-600">
                  {(a.size / 1024).toFixed(0)} KB
                </span>
                <button
                  onClick={() => onDeleteAttachment(a.id)}
                  className="shrink-0 text-slate-600 transition hover:text-rose-400"
                  aria-label="Rimuovi allegato"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Azioni */}
      <footer className="flex items-center justify-between gap-2 border-t border-white/10 p-4">
        <button
          onClick={() => setLinkingFrom(isLinking ? null : topic.id)}
          className={`rounded-lg border px-3 py-2 text-sm transition ${
            isLinking
              ? "border-cyan-400/60 bg-cyan-500/20 text-cyan-200"
              : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/[0.08]"
          }`}
        >
          {isLinking ? "Scegli una molecola…" : "🔗 Collega"}
        </button>
        <button
          onClick={onDeleteTopic}
          className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300 transition hover:bg-rose-500/20"
        >
          Elimina
        </button>
      </footer>
    </>
  );
}
