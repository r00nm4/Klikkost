import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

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
      { message: "Data masuk tidak valid." },
      { status: 400 }
    );
  }

  const input = body as Record<string, unknown>;
  const email =
    typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const password = typeof input.password === "string" ? input.password : "";

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !password ||
    new TextEncoder().encode(password).byteLength > 72
  ) {
    return NextResponse.json(
      { message: "Email atau kata sandi tidak valid." },
      { status: 400 }
    );
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { message: "Email atau kata sandi salah." },
        { status: 401 }
      );
    }

    let profile = await prisma.user.findUnique({
      where: { id: data.user.id },
      select: {
        id: true,
        fullName: true,
        role: true,
        verificationStatus: true,
      },
    });

    if (!profile) {
      profile = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          fullName: true,
          role: true,
          verificationStatus: true,
        },
      });
    }

    if (!profile) {
      const metaName =
        typeof data.user.user_metadata?.fullName === "string" &&
        data.user.user_metadata.fullName.trim()
          ? data.user.user_metadata.fullName.trim()
          : email.split("@")[0] || "Pengguna KlikKost";

      profile = await prisma.user.create({
        data: {
          id: data.user.id,
          email,
          fullName: metaName,
          role: "OWNER",
          verificationStatus: "PENDING",
        },
        select: {
          id: true,
          fullName: true,
          role: true,
          verificationStatus: true,
        },
      });
    }

    const redirectTo = profile.role === "ADMIN" ? "/admin" : "/akun";

    return NextResponse.json({
      user: {
        id: profile.id,
        name: profile.fullName,
        fullName: profile.fullName,
        role: profile.role,
        verificationStatus: profile.verificationStatus,
      },
      redirectTo,
    });
  } catch (error) {
    console.error("Gagal login Supabase:", error);
    return NextResponse.json(
      { message: "Layanan autentikasi sedang bermasalah. Coba lagi." },
      { status: 500 }
    );
  }
}
