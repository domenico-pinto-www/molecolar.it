import { prisma } from "@/lib/prisma";

/** Verifica che il progetto appartenga all'utente. */
export async function ownsProject(userId: string, projectId: string) {
  const p = await prisma.project.findFirst({
    where: { id: projectId, ownerId: userId },
    select: { id: true },
  });
  return !!p;
}

/** Ritorna il topic se appartiene (via progetto) all'utente, altrimenti null. */
export async function ownedTopic(userId: string, topicId: string) {
  return prisma.topic.findFirst({
    where: { id: topicId, project: { ownerId: userId } },
    select: { id: true, projectId: true },
  });
}
