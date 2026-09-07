import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { readSession } from "@/lib/auth";
import { MEDIA_MAX_BYTES } from "@/lib/mediaKind";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const session = await readSession();
    if (!session) {
      return NextResponse.json({ error: "Faça login." }, { status: 401 });
    }
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      return NextResponse.json({ error: "Envio direto indisponível." }, { status: 503 });
    }

    const body = (await request.json()) as HandleUploadBody;
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async () => {
        const still = await readSession();
        if (!still) throw new Error("Faça login.");
        return {
          allowedContentTypes: [
            "image/jpeg",
            "image/png",
            "image/gif",
            "image/webp",
            "image/heic",
            "image/heif",
            "video/mp4",
            "video/webm",
            "video/quicktime",
            "video/x-m4v",
            "video/3gpp",
          ],
          addRandomSuffix: true,
          maximumSizeInBytes: MEDIA_MAX_BYTES,
          validUntil: Date.now() + 60 * 60 * 1000,
          tokenPayload: JSON.stringify({ userId: still.id }),
        };
      },
      onUploadCompleted: async () => {
        // o post é gravado depois, no /api/posts
      },
    });
    return NextResponse.json(json);
  } catch (error) {
    console.error("Erro no upload:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Não deu para enviar." },
      { status: 400 },
    );
  }
}
