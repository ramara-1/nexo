import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/auth";
import { isPostKind, isSpaceCard, isVisibility } from "@/lib/catalog";
import { setPostSpaceCard } from "@/lib/spaceCard";
import { followingIds } from "@/lib/access";
import { postInclude, visiblePosts } from "@/lib/postsQuery";
import { serializePost } from "@/lib/serialize";
import { notify } from "@/lib/notify";
import { like } from "@/lib/like";
import { saveUpload } from "@/lib/upload";
import { isBlobMediaUrl, mediaKindOf } from "@/lib/mediaKind";
import { MediaStatus, MediaType } from "@prisma/client";
import { uploadedR2Object } from "@/lib/r2";

export async function GET(request: Request) {
  const session = await readSession();
  if (!session) {
    return NextResponse.json({ error: "Entre para ver o fio." }, { status: 401 });
  }
  const { searchParams } = new URL(request.url);
  const tab = searchParams.get("tab") ?? "for-you";
  const handle = searchParams.get("handle");
  const q = searchParams.get("q")?.trim() ?? "";
  const helpOnly = searchParams.get("help") === "1";

  const following = await followingIds(session.id);
  let where: Parameters<typeof visiblePosts>[1] = {};

  if (handle) {
    where = { author: { handle: handle.toLowerCase() } };
  } else if (helpOnly || tab === "help") {
    where = { kind: "help" };
  } else if (tab === "idea") where = { kind: "idea" };
  else if (tab === "learning") where = { kind: "learning" };
  else if (tab === "achievement") where = { kind: { in: ["achievement", "done"] } };
  else if (tab === "projects") where = { projectId: { not: null } };
  else if (tab === "for-you") {
    where = { authorId: { in: [...following, session.id] } };
  }

  if (q) {
    where = {
      AND: [
        where,
        {
          OR: [
            { body: like(q) },
            { location: like(q) },
            { project: { title: like(q) } },
          ],
        },
      ],
    };
  }

  const posts = await visiblePosts(session.id, where);
  return NextResponse.json({ posts });
}

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) {
      return NextResponse.json({ error: "Faça login." }, { status: 401 });
    }

    const form = await request.formData();
    const body = String(form.get("body") ?? "").trim();
    const kind = String(form.get("kind") ?? "talk");
    const visibility = String(form.get("visibility") ?? "public");
    const location = String(form.get("location") ?? "").trim() || null;
    const projectId = String(form.get("projectId") ?? "").trim() || null;
    const projectTitle = String(form.get("projectTitle") ?? "").trim();
    const projectStatus = String(form.get("projectStatus") ?? "").trim();
    const file = form.get("file");
    const remoteUrl = String(form.get("mediaUrl") ?? "").trim();
    const remoteKind = String(form.get("mediaKind") ?? "").trim();
    const remoteName = String(form.get("fileName") ?? "").trim();
    const stagedMediaId = String(form.get("mediaId") ?? "").trim();
    const spaceCard = String(form.get("spaceCard") ?? "").trim();

    if (!isPostKind(kind)) {
      return NextResponse.json({ error: "Tipo inválido." }, { status: 400 });
    }
    if (!isVisibility(visibility)) {
      return NextResponse.json({ error: "Privacidade inválida." }, { status: 400 });
    }
    const hasFile = file instanceof File && file.size > 0;
    const hasRemote = isBlobMediaUrl(remoteUrl) && (remoteKind === "image" || remoteKind === "video");
    const hasStagedMedia = Boolean(stagedMediaId);
    if (body.length > 2000) {
      return NextResponse.json({ error: "O texto pode ter no máximo 2000 caracteres." }, { status: 400 });
    }
    if (!body && !hasFile && !hasRemote && !hasStagedMedia) {
      return NextResponse.json({ error: "Escreva um texto ou escolha uma foto/vídeo." }, { status: 400 });
    }
    if ((hasFile || hasRemote || hasStagedMedia) && !isSpaceCard(spaceCard)) {
      return NextResponse.json({ error: "Escolha o card para essa foto ou vídeo." }, { status: 400 });
    }
    if (spaceCard && !isSpaceCard(spaceCard)) {
      return NextResponse.json({ error: "Card inválido." }, { status: 400 });
    }

    let mediaUrl: string | null = null;
    let mediaKind: string | null = null;
    let fileName: string | null = null;
    let verifiedR2Media: {
      id: string;
      userId: string;
      objectKey: string;
      type: MediaType;
      size: number;
      contentType: string;
      fileName: string;
      url: string;
      status: MediaStatus;
    } | null = null;
    if (hasStagedMedia) {
      verifiedR2Media = await prisma.media.findUnique({
        where: { id: stagedMediaId },
        select: {
          id: true,
          userId: true,
          objectKey: true,
          type: true,
          size: true,
          contentType: true,
          fileName: true,
          url: true,
          status: true,
        },
      }) as {
        id: string;
        userId: string;
        objectKey: string;
        type: MediaType;
        size: number;
        contentType: string;
        fileName: string;
        url: string;
        status: MediaStatus;
      } | null;
      if (
        !verifiedR2Media || verifiedR2Media.userId !== session.id ||
        verifiedR2Media.status !== MediaStatus.PENDING ||
        (remoteUrl && remoteUrl !== verifiedR2Media.url) ||
        (remoteKind && remoteKind !== verifiedR2Media.type.toLowerCase())
      ) {
        return NextResponse.json({ error: "Upload inválido ou expirado." }, { status: 400 });
      }
      try {
        const uploaded = await uploadedR2Object({ key: verifiedR2Media.objectKey });
        if (
          uploaded.ContentLength !== verifiedR2Media.size ||
          uploaded.ContentType !== verifiedR2Media.contentType
        ) {
          return NextResponse.json({ error: "O arquivo enviado não corresponde ao upload autorizado." }, { status: 400 });
        }
      } catch {
        return NextResponse.json({ error: "O upload ainda não chegou ao armazenamento." }, { status: 400 });
      }
      mediaUrl = verifiedR2Media.url;
      mediaKind = verifiedR2Media.type.toLowerCase();
      fileName = verifiedR2Media.fileName;
    } else if (hasRemote) {
      mediaUrl = remoteUrl;
      mediaKind = remoteKind;
      fileName = remoteName || (remoteKind === "video" ? "video.mp4" : "foto.jpg");
    } else if (hasFile && file instanceof File) {
      try {
        if (!mediaKindOf(file)) {
          return NextResponse.json({ error: "Escolha uma foto ou um vídeo." }, { status: 400 });
        }
        const saved = await saveUpload(file);
        mediaUrl = saved.url;
        mediaKind = saved.mediaKind;
        fileName = saved.fileName;
      } catch (err) {
        return NextResponse.json(
          { error: err instanceof Error ? err.message : "Não deu para enviar o arquivo." },
          { status: 400 },
        );
      }
    }

    let resolvedProjectId = projectId;
    if (projectTitle && !projectId) {
      const created = await prisma.project.create({
        data: {
          title: projectTitle,
          status: projectStatus || (kind === "idea" ? "idea" : "building"),
          visibility,
          authorId: session.id,
        },
      });
      resolvedProjectId = created.id;
    }

    if (resolvedProjectId) {
      const project = await prisma.project.findFirst({
        where: { id: resolvedProjectId, authorId: session.id },
      });
      if (!project) {
        return NextResponse.json({ error: "Projeto não encontrado." }, { status: 404 });
      }
      if (projectStatus) {
        await prisma.project.update({
          where: { id: project.id },
          data: { status: projectStatus },
        });
        if (projectStatus === "done") {
          const followers = await prisma.follow.findMany({
            where: { followingId: session.id },
            select: { followerId: true },
          });
          await Promise.all(
            followers.map((row) =>
              notify({
                userId: row.followerId,
                actorId: session.id,
                type: "project_done",
              }),
            ),
          );
        }
      }
    }

    const post = await prisma.$transaction(async (transaction) => {
      const created = await transaction.post.create({
        data: {
          body,
          kind,
          visibility,
          location,
          mediaUrl,
          mediaKind,
          fileName,
          authorId: session.id,
          projectId: resolvedProjectId,
        },
      });
      if (verifiedR2Media) {
        const claimed = await transaction.media.updateMany({
          where: { id: verifiedR2Media.id, userId: session.id, status: MediaStatus.PENDING },
          data: { postId: created.id, status: MediaStatus.READY },
        });
        if (claimed.count !== 1) throw new Error("Este upload já foi usado ou expirou.");
      }
      return transaction.post.findUniqueOrThrow({
        where: { id: created.id },
        include: postInclude,
      });
    });

    if (spaceCard) {
      try {
        await setPostSpaceCard(post.id, spaceCard);
      } catch {
        // coluna ainda não existia neste ambiente
      }
    }

    return NextResponse.json({
      post: { ...serializePost(post, session.id), spaceCard: spaceCard || null },
    });
  } catch (error) {
    console.error("Erro ao criar post:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não deu para publicar. Tente novamente." },
      { status: 500 },
    );
  }
}
