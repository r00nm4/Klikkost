import { NextResponse } from "next/server";
import { OwnerVerificationStatus, Prisma, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from "@/lib/supabase/server";

function normalizeWhatsapp(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
    ? digits
    : digits.startsWith("8")
    ? `62${digits}`
    : digits;

  return /^628\d{7,13}$/.test(normalized) ? normalized : null;
}

export async function POST(request: Request) {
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
      { message: "Data pendaftaran tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const fullName =
    typeof input.fullName === "string"
      ? input.fullName.trim()
      : typeof input.name === "string"
      ? input.name.trim()
      : "";
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const rawPhone =
    typeof input.phoneWhatsApp === "string" ? input.phoneWhatsApp.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (!fullName || fullName.length > 100) {
    return NextResponse.json(
      { message: "Nama lengkap wajib diisi dan maksimal 100 karakter." },
      { status: 400 }
    );
  }

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { message: "Alamat email tidak valid." },
      { status: 400 }
    );
  }

  const phoneWhatsApp = normalizeWhatsapp(rawPhone);
  if (!phoneWhatsApp) {
    return NextResponse.json(
      {
        message:
          "Nomor WhatsApp tidak valid. Gunakan format 628... atau 08... (9-15 digit).",
      },
      { status: 400 }
    );
  }

  if (
    password.length < 8 ||
    new TextEncoder().encode(password).byteLength > 72
  ) {
    return NextResponse.json(
      { message: "Kata sandi minimal 8 karakter dan maksimal 72 byte." },
      { status: 400 }
    );
  }

  try {
    const existingPrisma = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingPrisma) {
      return NextResponse.json(
        { message: "Email tersebut sudah terdaftar." },
        { status: 409 }
      );
    }

    const supabaseAdmin = createSupabaseAdminClient();
    const { data: createdAuth, error: authError } =
      await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          fullName,
          phoneWhatsApp,
          role: "OWNER",
        },
      });

    if (authError || !createdAuth.user) {
      const msg = authError?.message?.toLowerCase() ?? "";
      if (msg.includes("already") || msg.includes("registered")) {
        return NextResponse.json(
          { message: "Email tersebut sudah terdaftar." },
          { status: 409 }
        );
      }
      return NextResponse.json(
        {
          message:
            authError?.message || "Pendaftaran akun di layanan autentikasi gagal.",
        },
        { status: 400 }
      );
    }

    const user = await prisma.user.create({
      data: {
        id: createdAuth.user.id,
        email,
        fullName,
        phoneWhatsApp,
        role: Role.OWNER,
        verificationStatus: OwnerVerificationStatus.PENDING,
      },
      select: {
        id: true,
        fullName: true,
        role: true,
        verificationStatus: true,
      },
    });

    const supabase = await createSupabaseServerClient();
    await supabase.auth.signInWithPassword({ email, password });

    return NextResponse.json(
      {
        user: {
          id: user.id,
          name: user.fullName,
          fullName: user.fullName,
          role: user.role,
          verificationStatus: user.verificationStatus,
        },
        redirectTo: "/akun",
      },
      { status: 201 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { message: "Email tersebut sudah terdaftar." },
        { status: 409 }
      );
    }
    console.error("Gagal mendaftar:", error);
    return NextResponse.json(
      { message: "Terjadi kesalahan saat mendaftarkan akun." },
      { status: 500 }
    );
  }
}
