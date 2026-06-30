import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { deleteUpload } from "@/lib/storage";

type Params = { params: Promise<{ id: string }> };

export async function DELETE(_req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  const attachment = await prisma.attachment.findFirst({
    where: { id, topic: { project: { ownerId: userId } } },
  });
  if (!attachment) return NextResponse.json({ error: "Non trovato" }, { status: 404 });

  await prisma.attachment.delete({ where: { id } });
  await deleteUpload(attachment.url);
  return NextResponse.json({ ok: true });
}
