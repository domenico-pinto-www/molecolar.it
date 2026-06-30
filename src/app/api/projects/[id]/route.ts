import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";

type Params = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  const project = await prisma.project.findFirst({
    where: { id, ownerId: userId },
    include: {
      topics: {
        orderBy: { createdAt: "asc" },
        include: { attachments: true },
      },
    },
  });
  if (!project) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  const bonds = await prisma.bond.findMany({
    where: { source: { projectId: id } },
    select: { id: true, sourceId: true, targetId: true },
  });

  return NextResponse.json({ project, bonds });
}

export async function PATCH(req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  const owned = await prisma.project.findFirst({ where: { id, ownerId: userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const project = await prisma.project.update({
    where: { id },
    data: {
      ...(body.title !== undefined ? { title: String(body.title).trim() } : {}),
      ...(body.description !== undefined ? { description: body.description ? String(body.description) : null } : {}),
    },
  });
  return NextResponse.json({ project });
}

export async function DELETE(_req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  const owned = await prisma.project.findFirst({ where: { id, ownerId: userId }, select: { id: true } });
  if (!owned) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  await prisma.project.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
