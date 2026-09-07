import { isBlobMediaUrl, mediaKindOf, mediaSizeError } from "@/lib/mediaKind";

export async function addMediaToForm(form: FormData, file: File) {
  const kind = mediaKindOf(file);
  if (!kind) {
    throw new Error("Escolha uma foto ou um vídeo.");
  }
  const tooBig = mediaSizeError(file);
  if (tooBig) throw new Error(tooBig);

  try {
    const { upload } = await import("@vercel/blob/client");
    const blob = await upload(`nexo/${Date.now()}-${file.name || (kind === "video" ? "video.mp4" : "foto.jpg")}`, file, {
      access: "public",
      handleUploadUrl: "/api/upload",
    });
    if (!isBlobMediaUrl(blob.url)) {
      throw new Error("URL de mídia inválida.");
    }
    form.set("mediaUrl", blob.url);
    form.set("mediaKind", kind);
    form.set("fileName", file.name);
    return;
  } catch (error) {
    if (error instanceof Error && /login|grande|inválid|Escolha/i.test(error.message)) {
      throw error;
    }
    const local =
      typeof window !== "undefined" && /localhost|127\.0\.0\.1/.test(window.location.hostname);
    if (!local && file.size > 4 * 1024 * 1024) {
      throw new Error("Esse vídeo é grande demais para o site agora. Tente um mais curto.");
    }
    form.set("file", file);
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
    throw new Error("Esse vídeo é grande demais para o envio. Tente um menor, até 40 MB.");
  }
  throw new Error(data.error || "Não deu para publicar.");
}
