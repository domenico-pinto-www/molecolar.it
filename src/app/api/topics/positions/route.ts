import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";

// Aggiorna in blocco le posizioni 3D di più molecole (es. dopo il ripiegamento).
export async function PATCH(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const positions: unknown[] | null = Array.isArray(body.positions)
    ? body.positions
    : null;
  if (!positions) {
    return NextResponse.json({ error: "positions[] obbligatorio" }, { status: 400 });
  }

  const clean = positions
    .filter(
      (p: unknown): p is { id: string; posX: number; posY: number; posZ: number } =>
        !!p &&
        typeof (p as { id?: unknown }).id === "string" &&
        typeof (p as { posX?: unknown }).posX === "number" &&
        typeof (p as { posY?: unknown }).posY === "number" &&
        typeof (p as { posZ?: unknown }).posZ === "number",
    )
    .slice(0, 2000);

  if (clean.length === 0) {
    return NextResponse.json({ error: "Nessuna posizione valida" }, { status: 400 });
  }

  // Verifica che tutte le molecole appartengano all'utente.
  const ids = clean.map((p) => p.id);
  const owned = await prisma.topic.findMany({
    where: { id: { in: ids }, project: { ownerId: userId } },
    select: { id: true },
  });
  if (owned.length !== ids.length) {
    return NextResponse.json({ error: "Molecole non trovate" }, { status: 404 });
  }

  await prisma.$transaction(
    clean.map((p) =>
      prisma.topic.update({
        where: { id: p.id },
        data: { posX: p.posX, posY: p.posY, posZ: p.posZ },
      }),
    ),
  );

  return NextResponse.json({ ok: true, count: clean.length });
}
