import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { ownedTopic } from "@/lib/ownership";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  if (!(await ownedTopic(userId, id))) {
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  }

  const body = await req.json().catch(() => ({}));
  const data: Record<string, unknown> = {};
  if (body.title !== undefined) data.title = String(body.title).trim();
  if (body.content !== undefined) data.content = String(body.content);
  if (body.color !== undefined) data.color = String(body.color);
  if (typeof body.posX === "number") data.posX = body.posX;
  if (typeof body.posY === "number") data.posY = body.posY;
  if (typeof body.posZ === "number") data.posZ = body.posZ;

  const topic = await prisma.topic.update({
    where: { id },
    data,
    include: { attachments: true },
  });
  return NextResponse.json({ topic });
}

export async function DELETE(_req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  if (!(await ownedTopic(userId, id))) {
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  }
  await prisma.topic.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
