import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { MediaStatus, MediaType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { readSession } from "@/lib/auth";
import { MEDIA_MAX_BYTES } from "@/lib/mediaKind";
import { createR2UploadUrl } from "@/lib/r2";

const ALLOWED_TYPES = new Set([
  "image/jpeg", "image/png", "image/gif", "image/webp", "image/heic", "image/heif",
  "video/mp4", "video/webm", "video/quicktime", "video/x-m4v", "video/3gpp",
]);

function extension(fileName: string) {
  const ext = fileName.toLowerCase().match(/\.[a-z0-9]{1,8}$/)?.[0];
  return ext ?? "";
}

export async function POST(request: Request) {
  const session = await readSession();
  if (!session) return NextResponse.json({ error: "Faça login." }, { status: 401 });

  let body: { fileName?: string; contentType?: string; size?: number; type?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Metadados de arquivo inválidos." }, { status: 400 });
  }

  const fileName = body.fileName?.trim().slice(0, 180) ?? "";
  const contentType = body.contentType?.trim().toLowerCase() ?? "";
  const size = body.size;
  const type = body.type === "IMAGE" ? MediaType.IMAGE : body.type === "VIDEO" ? MediaType.VIDEO : null;
  if (!fileName || !type || !Number.isSafeInteger(size) || !size || size < 1 || size > MEDIA_MAX_BYTES) {
    return NextResponse.json({ error: "Arquivo inválido ou maior que 40 MB." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(contentType) || (type === MediaType.IMAGE) !== contentType.startsWith("image/")) {
    return NextResponse.json({ error: "Formato de arquivo não permitido." }, { status: 400 });
  }

  try {
    const id = randomUUID();
    const objectKey = `nexo/${session.id}/${id}${extension(fileName)}`;
    const signed = await createR2UploadUrl({ key: objectKey, contentType });
    const media = await prisma.media.create({
      data: {
        id,
        objectKey,
        url: signed.url,
        type,
        size,
        contentType,
        fileName,
        userId: session.id,
        status: MediaStatus.PENDING,
      },
      select: { id: true },
    });
    return NextResponse.json({
      mediaId: media.id,
      uploadUrl: signed.uploadUrl,
      url: signed.url,
      expiresIn: 300,
    });
  } catch (error) {
    console.error("Erro ao gerar URL de upload R2:", error);
    return NextResponse.json(
      { error: "Upload direto não está configurado corretamente no servidor." },
      { status: 503 },
    );
  }
}