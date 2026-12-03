import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/currentUser";
import { prisma } from "@/lib/prisma";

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

export async function PATCH(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { message: "Sesi tidak ditemukan. Silakan masuk kembali." },
      { status: 401 }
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
      { message: "Data profil tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const fullName =
    typeof input.fullName === "string" ? input.fullName.trim() : "";
  const rawPhone =
    typeof input.phoneWhatsApp === "string" ? input.phoneWhatsApp.trim() : "";

  if (!fullName || fullName.length > 100) {
    return NextResponse.json(
      { message: "Nama lengkap wajib diisi dan maksimal 100 karakter." },
      { status: 400 }
    );
  }

  const phoneWhatsApp = normalizeWhatsapp(rawPhone);
  if (!phoneWhatsApp) {
    return NextResponse.json(
      {
        message:
          "Nomor WhatsApp harus valid dengan awalan 628... (9-15 digit).",
      },
      { status: 400 }
    );
  }

  try {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        fullName,
        phoneWhatsApp,
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phoneWhatsApp: true,
        role: true,
        verificationStatus: true,
      },
    });

    await prisma.kost.updateMany({
      where: { ownerId: user.id },
      data: {
        ownerName: fullName,
        ownerWhatsapp: phoneWhatsApp,
      },
    });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("Gagal memperbarui profil:", error);
    return NextResponse.json(
      { message: "Gagal memperbarui profil." },
      { status: 500 }
    );
  }
}
