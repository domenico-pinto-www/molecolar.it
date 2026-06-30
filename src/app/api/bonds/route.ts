import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { ownedTopic } from "@/lib/ownership";

// Crea un legame (bond) tra due molecole dello stesso universo.
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const sourceId = String(body.sourceId ?? "");
  const targetId = String(body.targetId ?? "");
  if (!sourceId || !targetId || sourceId === targetId) {
    return NextResponse.json({ error: "sourceId e targetId distinti obbligatori" }, { status: 400 });
  }

  const a = await ownedTopic(userId, sourceId);
  const b = await ownedTopic(userId, targetId);
  if (!a || !b || a.projectId !== b.projectId) {
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  }

  const bond = await prisma.bond
    .create({ data: { sourceId, targetId } })
    .catch(() => null); // unique: ignora duplicati
  if (!bond) {
    return NextResponse.json({ error: "Legame già esistente" }, { status: 409 });
  }
  return NextResponse.json({ bond }, { status: 201 });
}

export async function DELETE(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id obbligatorio" }, { status: 400 });

  const bond = await prisma.bond.findFirst({
    where: { id, source: { project: { ownerId: userId } } },
    select: { id: true },
  });
  if (!bond) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  await prisma.bond.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
