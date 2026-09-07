import { NextResponse } from "next/server";
import { readUpload } from "@/lib/upload";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!/^[a-f0-9]+$/i.test(id)) {
    return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
  }
  const row = await readUpload(id);
  if (!row) {
    return NextResponse.json({ error: "Arquivo não encontrado." }, { status: 404 });
  }
  return new NextResponse(Buffer.from(row.data), {
    headers: {
      "Content-Type": row.mime,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Disposition": `inline; filename="${encodeURIComponent(row.fileName)}"`,
    },
  });
}
