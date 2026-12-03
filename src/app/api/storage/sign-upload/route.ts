import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

const BUCKET_NAME = "kost-media";
const MAX_PHOTO_BYTES = 15 * 1024 * 1024;
const MAX_VIDEO_BYTES = 100 * 1024 * 1024;

const ALLOWED_PHOTO_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const ALLOWED_VIDEO_TYPES = new Set(["video/mp4", "video/webm"]);

function safeExt(fileName: string, contentType: string, kind: "photo" | "video360") {
  if (kind === "video360") {
    return contentType === "video/webm" ? "webm" : "mp4";
  }
  if (contentType === "image/webp") return "webp";
  if (contentType === "image/png") return "png";
  const match = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  if (match && ["jpg", "jpeg", "png", "webp"].includes(match[1])) {
    return match[1];
  }
  return "jpg";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { message: "Anda harus masuk terlebih dahulu." },
      { status: 401 }
    );
  }

  if (user.role === "OWNER" && user.verificationStatus !== "APPROVED") {
    return NextResponse.json(
      {
        message:
          "Akun Pemilik Kost harus disetujui Admin sebelum mengunggah media.",
      },
      { status: 403 }
    );
  }

  if (user.role !== "ADMIN" && user.role !== "OWNER") {
    return NextResponse.json(
      { message: "Akses ditolak." },
      { status: 403 }
    );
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

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { message: "Payload tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const kind = input.kind === "video360" ? "video360" : "photo";
  const fileName =
    typeof input.fileName === "string" ? input.fileName : "upload";
  const contentType =
    typeof input.contentType === "string" ? input.contentType : "";
  const fileSize = typeof input.fileSize === "number" ? input.fileSize : 0;

  if (kind === "video360" && user.role !== "ADMIN") {
    return NextResponse.json(
      { message: "Hanya Admin KlikKost yang dapat mengunggah video 360°." },
      { status: 403 }
    );
  }

  if (kind === "photo") {
    if (!ALLOWED_PHOTO_TYPES.has(contentType)) {
      return NextResponse.json(
        { message: "Format foto harus JPG, PNG, atau WebP." },
        { status: 400 }
      );
    }
    if (fileSize <= 0 || fileSize > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { message: "Ukuran foto maksimal 15 MB." },
        { status: 400 }
      );
    }
  } else {
    if (!ALLOWED_VIDEO_TYPES.has(contentType)) {
      return NextResponse.json(
        { message: "Format video 360° harus MP4 atau WebM." },
        { status: 400 }
      );
    }
    if (fileSize <= 0 || fileSize > MAX_VIDEO_BYTES) {
      return NextResponse.json(
        { message: "Ukuran video maksimal 100 MB." },
        { status: 400 }
      );
    }
  }

  try {
    const supabaseAdmin = createSupabaseAdminClient();
    const ext = safeExt(fileName, contentType, kind);
    const randomSuffix = Math.random().toString(36).slice(2, 10);
    const folder = kind === "video360" ? "videos360" : "photos";
    const path = `${folder}/${user.id}/${Date.now()}-${randomSuffix}.${ext}`;

    const { data, error } = await supabaseAdmin.storage
      .from(BUCKET_NAME)
      .createSignedUploadUrl(path);

    if (error || !data) {
      return NextResponse.json(
        { message: error?.message || "Gagal membuat URL unggah." },
        { status: 500 }
      );
    }

    const { data: pub } = supabaseAdmin.storage
      .from(BUCKET_NAME)
      .getPublicUrl(path);

    return NextResponse.json({
      path: data.path,
      token: data.token,
      signedUrl: data.signedUrl,
      publicUrl: pub.publicUrl,
    });
  } catch (error) {
    console.error("Gagal menyiapkan signed upload:", error);
    return NextResponse.json(
      { message: "Gagal terhubung ke Supabase Storage." },
      { status: 500 }
    );
  }
}
