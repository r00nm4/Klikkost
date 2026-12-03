import "server-only";
import type { OwnerVerificationStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  name: string;
  phoneWhatsApp: string | null;
  role: Role;
  verificationStatus: OwnerVerificationStatus;
  rejectionNote: string | null;
};

const userSelect = {
  id: true,
  email: true,
  fullName: true,
  phoneWhatsApp: true,
  role: true,
  verificationStatus: true,
  rejectionNote: true,
} as const;

export async function getCurrentUser(): Promise<CurrentUser | null> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser();

    if (error || !authUser || !authUser.email) {
      return null;
    }

    let profile = await prisma.user.findUnique({
      where: { id: authUser.id },
      select: userSelect,
    });

    if (!profile) {
      profile = await prisma.user.findUnique({
        where: { email: authUser.email.toLowerCase() },
        select: userSelect,
      });
    }

    if (!profile) {
      const metaName =
        typeof authUser.user_metadata?.fullName === "string" &&
        authUser.user_metadata.fullName.trim()
          ? authUser.user_metadata.fullName.trim()
          : authUser.email.split("@")[0] || "Pengguna KlikKost";

      profile = await prisma.user.create({
        data: {
          id: authUser.id,
          email: authUser.email.toLowerCase(),
          fullName: metaName,
          phoneWhatsApp:
            typeof authUser.user_metadata?.phoneWhatsApp === "string"
              ? authUser.user_metadata.phoneWhatsApp
              : null,
          role: "OWNER",
          verificationStatus: "PENDING",
        },
        select: userSelect,
      });
    }

    return {
      ...profile,
      name: profile.fullName,
    };
  } catch {
    return null;
  }
}
