import { writeFile, mkdir, unlink } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function safeName(filename: string) {
  return filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
}

/** Salva un file su disco, ritorna la url pubblica. */
export async function saveUpload(file: File) {
  await mkdir(UPLOAD_DIR, { recursive: true });
  const id = randomBytes(8).toString("hex");
  const stored = `${id}-${safeName(file.name || "file")}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(UPLOAD_DIR, stored), buffer);
  return {
    url: `/uploads/${stored}`,
    size: buffer.length,
    mimeType: file.type || "application/octet-stream",
    filename: file.name || stored,
  };
}

/** Cancella un file dato il suo url pubblico (/uploads/...). */
export async function deleteUpload(url: string) {
  if (!url.startsWith("/uploads/")) return;
  const stored = url.replace("/uploads/", "");
  await unlink(path.join(UPLOAD_DIR, stored)).catch(() => {});
}
