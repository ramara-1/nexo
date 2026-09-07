export function mediaKindOf(file: { name?: string; type?: string }) {
  const mime = file.type ?? "";
  if (mime.startsWith("image/")) return "image" as const;
  if (mime.startsWith("video/")) return "video" as const;
  const ext = (file.name ?? "").split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "heic", "heif"].includes(ext)) return "image" as const;
  if (["mp4", "webm", "mov", "m4v", "avi", "mkv", "3gp"].includes(ext)) return "video" as const;
  return null;
}

export const MEDIA_MAX_BYTES = 40 * 1024 * 1024;

export function mediaSizeError(file: { size: number }) {
  if (file.size <= MEDIA_MAX_BYTES) return null;
  return "Esse vídeo ou foto é grande demais (máx. 40 MB).";
}

export function isBlobMediaUrl(url: string) {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      (parsed.hostname.endsWith(".blob.vercel-storage.com") ||
        parsed.hostname === "blob.vercel-storage.com")
    );
  } catch {
    return false;
  }
}
