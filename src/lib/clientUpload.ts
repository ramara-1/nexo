import { compressImageForUpload } from "@/lib/compressImage";
import { isBlobMediaUrl, mediaKindOf, mediaSizeError } from "@/lib/mediaKind";

const HOSTED_FALLBACK_MAX = 4 * 1024 * 1024;

function tooBigForHosted(file: File, kind: "image" | "video") {
  if (kind === "image") {
    return "Essa foto ainda ficou grande demais. Tente outra ou diminua a qualidade.";
  }
  return "Esse vídeo é grande demais para o site agora. Tente um mais curto (até 4 MB).";
}

export async function addMediaToForm(form: FormData, file: File) {
  let next = file;
  let kind = mediaKindOf(next);
  if (!kind) {
    throw new Error("Escolha uma foto ou um vídeo.");
  }

  if (kind === "image") {
    next = await compressImageForUpload(next);
    kind = mediaKindOf(next) ?? "image";
  }

  const tooBig = mediaSizeError(next);
  if (tooBig) throw new Error(tooBig);

  const presignResponse = await fetch("/api/media/presign", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fileName: next.name,
      contentType: next.type || (kind === "image" ? "image/jpeg" : "video/mp4"),
      size: next.size,
      type: kind === "image" ? "IMAGE" : "VIDEO",
    }),
  });
  if (presignResponse.ok) {
    const signed = (await presignResponse.json()) as {
      mediaId: string;
      uploadUrl: string;
      url: string;
    };
    const uploaded = await fetch(signed.uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": next.type || (kind === "image" ? "image/jpeg" : "video/mp4") },
      body: next,
    });
    if (!uploaded.ok) throw new Error("Não foi possível enviar o arquivo ao armazenamento.");
    form.set("mediaId", signed.mediaId);
    form.set("mediaUrl", signed.url);
    form.set("mediaKind", kind);
    form.set("fileName", next.name);
    return;
  }
  if (presignResponse.status !== 503) {
    const data = (await presignResponse.json().catch(() => ({}))) as { error?: string };
    throw new Error(data.error ?? "Não foi possível preparar o upload.");
  }

  try {
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(
      `nexo/${Date.now()}-${next.name || (kind === "video" ? "video.mp4" : "foto.jpg")}`,
      next,
      {
        access: "public",
        handleUploadUrl: "/api/upload",
      },
    );
    if (!isBlobMediaUrl(blob.url)) {
      throw new Error("URL de mídia inválida.");
    }
    form.set("mediaUrl", blob.url);
    form.set("mediaKind", kind);
    form.set("fileName", next.name);
    return;
  } catch (error) {
    if (error instanceof Error && /login|grande|inválid|Escolha|diminua/i.test(error.message)) {
      throw error;
    }
    const msg = error instanceof Error ? error.message : "";
    const local =
      typeof window !== "undefined" && /localhost|127\.0\.0\.1/.test(window.location.hostname);
    if (!local && next.size > HOSTED_FALLBACK_MAX) {
      throw new Error(
        msg.includes("indispon") || msg.includes("503")
          ? "Ainda não dá para enviar arquivo grande neste site. Estamos ligando o armazenamento."
          : tooBigForHosted(next, kind),
      );
    }
    form.set("file", next);
  }
}

export async function readApiError<T extends { error?: string; post?: unknown }>(res: Response) {
  let data: T;
  try {
    data = (await res.json()) as T;
  } catch {
    throw new Error(`Resposta inválida do servidor (${res.status})`);
  }
  if (res.ok) return data;
  if (res.status === 413) {
    throw new Error("Arquivo grande demais para o envio. Tente uma foto ou um vídeo menor.");
  }
  throw new Error(data.error || "Não deu para publicar.");
}
