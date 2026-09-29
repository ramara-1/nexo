import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { MEDIA_MAX_BYTES, mediaKindOf } from "@/lib/mediaKind";

export { mediaKindOf } from "@/lib/mediaKind";

const LOCAL_MAX = MEDIA_MAX_BYTES;
const HOSTED_MAX = 4 * 1024 * 1024;

export async function saveUpload(file: File) {
  const mediaKind = mediaKindOf(file);
  if (!mediaKind) {
    throw new Error("Escolha uma foto ou um vídeo.");
  }

  const hosted = Boolean(process.env.VERCEL);
  const canBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
  const max = hosted && !canBlob ? HOSTED_MAX : LOCAL_MAX;
  if (file.size > max) {
    throw new Error(
      hosted && !canBlob
        ? mediaKind === "image"
          ? "Essa foto é grande demais (máx. 4 MB no site publicado)."
          : "Esse vídeo é grande demais (máx. 4 MB no site publicado)."
        : "Arquivo grande demais (máx. 40 MB).",
    );
  }

  const ext = path.extname(file.name).slice(0, 8) || (mediaKind === "video" ? ".mp4" : ".jpg");
  const name = `${Date.now()}-${randomBytes(6).toString("hex")}${ext}`;

  if (canBlob) {
    try {
      const { put } = await import("@vercel/blob");
      const blob = await put(`nexo/${name}`, file, { access: "public", addRandomSuffix: false });
      return { url: blob.url, mediaKind, fileName: file.name };
    } catch {
      // cai no disco ou no banco
    }
  }

  if (hosted) {
    const id = randomBytes(12).toString("hex");
    const data = Buffer.from(await file.arrayBuffer());
    const mime = file.type || (mediaKind === "video" ? "video/mp4" : "image/jpeg");
    try {
      await prisma.$executeRaw`
        INSERT INTO "Upload" (id, data, mime, "fileName", kind, "createdAt")
        VALUES (${id}, ${data}, ${mime}, ${file.name}, ${mediaKind}, NOW())
      `;
      return { url: `/api/media/${id}`, mediaKind, fileName: file.name };
    } catch (error) {
      console.error("Erro ao salvar upload no banco:", error);
      throw new Error("Não deu para salvar o arquivo. Tente novamente.");
    }
  }

  const dir = path.join(process.cwd(), "public", "uploads");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return { url: `/uploads/${name}`, mediaKind, fileName: file.name };
}

export async function readUpload(id: string) {
  const rows = await prisma.$queryRaw<
    { id: string; data: Uint8Array; mime: string; fileName: string }[]
  >`
    SELECT id, data, mime, "fileName" FROM "Upload" WHERE id = ${id} LIMIT 1
  `;
  return rows[0] ?? null;
}
