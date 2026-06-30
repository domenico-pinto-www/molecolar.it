import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { ownedTopic } from "@/lib/ownership";
import { saveUpload } from "@/lib/storage";

const MAX_SIZE = 20 * 1024 * 1024; // 20 MB

type Params = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Params) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
  const { id } = await params;

  if (!(await ownedTopic(userId, id))) {
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  }

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Nessun file" }, { status: 400 });
  }
  if (file.size > MAX_SIZE) {
    return NextResponse.json({ error: "File troppo grande (max 20MB)" }, { status: 413 });
  }

  const saved = await saveUpload(file);
  const attachment = await prisma.attachment.create({
    data: { topicId: id, ...saved },
  });
  return NextResponse.json({ attachment }, { status: 201 });
}
