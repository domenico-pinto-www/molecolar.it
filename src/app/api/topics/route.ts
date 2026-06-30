import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getUserId } from "@/lib/session";
import { ownsProject } from "@/lib/ownership";

// Crea una nuova molecola (topic) in un universo.
export async function POST(req: Request) {
  const userId = await getUserId();
  if (!userId) return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const projectId = String(body.projectId ?? "");
  const title = String(body.title ?? "").trim();
  if (!projectId || !title) {
    return NextResponse.json({ error: "projectId e title obbligatori" }, { status: 400 });
  }
  if (!(await ownsProject(userId, projectId))) {
    return NextResponse.json({ error: "Non trovato" }, { status: 404 });
  }

  // Posizione: usa quella fornita, altrimenti spargi nello spazio.
  const rand = (s: number) => (Math.random() - 0.5) * s;
  const REST = 2.4; // lunghezza di legame del backbone

  // Se la nuova molecola nasce legata, la collochiamo accanto al suo vicino
  // (a distanza di legame) così la catena cresce ordinata invece che sparsa.
  const bondTo = body.bondTo ? String(body.bondTo) : null;
  const neighbor = bondTo
    ? await prisma.topic.findFirst({
        where: { id: bondTo, projectId },
        select: { id: true, posX: true, posY: true, posZ: true },
      })
    : null;

  let posX: number;
  let posY: number;
  let posZ: number;
  if (typeof body.posX === "number") {
    posX = body.posX;
    posY = typeof body.posY === "number" ? body.posY : 0;
    posZ = typeof body.posZ === "number" ? body.posZ : 0;
  } else if (neighbor) {
    // Direzione casuale uniforme sulla sfera, a lunghezza di legame dal vicino.
    const u = Math.random() * 2 - 1;
    const theta = Math.random() * Math.PI * 2;
    const r = Math.sqrt(1 - u * u);
    posX = neighbor.posX + r * Math.cos(theta) * REST;
    posY = neighbor.posY + r * Math.sin(theta) * REST;
    posZ = neighbor.posZ + u * REST;
  } else {
    posX = rand(10);
    posY = rand(10);
    posZ = rand(10);
  }

  const topic = await prisma.topic.create({
    data: {
      projectId,
      title,
      content: body.content ? String(body.content) : "",
      color: body.color ? String(body.color) : undefined,
      posX,
      posY,
      posZ,
    },
    include: { attachments: true },
  });

  // Crea il legame con il vicino (forma la struttura).
  if (neighbor) {
    await prisma.bond.create({
      data: { sourceId: neighbor.id, targetId: topic.id },
    });
  }

  return NextResponse.json({ topic }, { status: 201 });
}
