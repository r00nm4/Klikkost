import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const BUCKET_NAME = "kost-media";
const STORAGE_PUBLIC_MARKER = `/storage/v1/object/public/${BUCKET_NAME}/`;

function extractStoragePath(urlOrPath: string): string | null {
  const trimmed = urlOrPath.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const idx = trimmed.indexOf(STORAGE_PUBLIC_MARKER);
    if (idx === -1) return null;
    return decodeURIComponent(trimmed.slice(idx + STORAGE_PUBLIC_MARKER.length));
  }
  return trimmed;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "OWNER")) {
    return NextResponse.json({ message: "Akses ditolak." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  const rawUrl =
    body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>).url
      : null;

  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return NextResponse.json(
      { message: "URL media wajib diisi." },
      { status: 400 }
    );
  }

  const storagePath = extractStoragePath(rawUrl);
  if (!storagePath) {
    // External seed URLs (e.g., Unsplash) are not stored in kost-media bucket
    return NextResponse.json({ success: true, skippedExternal: true });
  }

  if (
    user.role !== "ADMIN" &&
    !storagePath.startsWith(`photos/${user.id}/`)
  ) {
    return NextResponse.json(
      { message: "Anda tidak memiliki izin menghapus file ini." },
      { status: 403 }
    );
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const { error } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .remove([storagePath]);

    if (error) {
      return NextResponse.json(
        { message: error.message || "Gagal menghapus media dari storage." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal menghapus media:", error);
    return NextResponse.json(
      { message: "Gagal menghapus media dari storage." },
      { status: 500 }
    );
  }
}
