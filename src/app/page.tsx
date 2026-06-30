import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { Universe } from "@/components/Universe";
import { AppShell } from "@/components/shell/AppShell";
import type { Bond, Topic } from "@/types/molecolar";

export default async function Home() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  let project = await prisma.project.findFirst({
    where: { ownerId: userId },
    orderBy: { updatedAt: "desc" },
  });
  if (!project) {
    project = await prisma.project.create({
      data: { title: "Il mio universo", ownerId: userId },
    });
  }

  const dbTopics = await prisma.topic.findMany({
    where: { projectId: project.id },
    include: { attachments: true },
    orderBy: { createdAt: "asc" },
  });
  const dbBonds = await prisma.bond.findMany({
    where: { source: { projectId: project.id } },
    select: { id: true, sourceId: true, targetId: true },
  });

  const topics: Topic[] = dbTopics.map((t) => ({
    id: t.id,
    title: t.title,
    content: t.content,
    color: t.color,
    posX: t.posX,
    posY: t.posY,
    posZ: t.posZ,
    attachments: t.attachments.map((a) => ({
      id: a.id,
      filename: a.filename,
      url: a.url,
      mimeType: a.mimeType,
      size: a.size,
    })),
  }));
  const bonds: Bond[] = dbBonds;

  return (
    <AppShell userName={session.user.name ?? null} projectTitle={project.title}>
      <Universe
        project={{
          id: project.id,
          title: project.title,
          description: project.description,
        }}
        initialTopics={topics}
        initialBonds={bonds}
      />
    </AppShell>
  );
}
