import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { getGcsBucket } from "@/lib/gcs";

export const runtime = "nodejs";

async function isAdmin(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET });
  return !!token;
}

// GET /api/admin/media — list uploaded files (newest first) from the GCS bucket.
export async function GET(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { bucket, bucketName } = await getGcsBucket();
  if (!bucket) {
    return NextResponse.json({ error: "GCS not configured" }, { status: 400 });
  }

  try {
    const [files] = await bucket.getFiles({
      prefix: "uploads/",
      autoPaginate: false,
      maxResults: 500,
    });

    const items = files
      .filter((f) => !f.name.endsWith("/"))
      .map((f) => ({
        name: f.name,
        url: `https://storage.googleapis.com/${bucketName}/${f.name}`,
        size: Number(f.metadata.size ?? 0),
        contentType: (f.metadata.contentType as string) ?? "",
        updated: (f.metadata.updated as string) ?? "",
      }))
      .sort((a, b) => (a.updated < b.updated ? 1 : -1));

    return NextResponse.json({ items });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "List failed: " + message.slice(0, 200) },
      { status: 500 }
    );
  }
}

// DELETE /api/admin/media?name=uploads/xyz — remove one uploaded file.
export async function DELETE(req: NextRequest) {
  if (!(await isAdmin(req))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const name = req.nextUrl.searchParams.get("name") ?? "";
  if (!name.startsWith("uploads/") || name.includes("..")) {
    return NextResponse.json({ error: "Invalid file name" }, { status: 400 });
  }

  const { bucket } = await getGcsBucket();
  if (!bucket) {
    return NextResponse.json({ error: "GCS not configured" }, { status: 400 });
  }

  try {
    await bucket.file(name).delete();
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: "Delete failed: " + message.slice(0, 200) },
      { status: 500 }
    );
  }
}
