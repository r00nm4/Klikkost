import { LeadEventType } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const VALID_EVENT_TYPES = new Set<string>([
  LeadEventType.WHATSAPP_CLICK,
  LeadEventType.VERIFIED_SPOTLIGHT_CLICK,
  LeadEventType.DETAIL_VIEW,
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Format payload analitik tidak valid." },
      { status: 400 }
    );
  }

  if (!isRecord(body)) {
    return NextResponse.json(
      { message: "Payload analitik harus berupa objek JSON." },
      { status: 400 }
    );
  }

  const kostId =
    typeof body.kostId === "string" ? body.kostId.trim() : "";
  const eventType =
    typeof body.eventType === "string" ? body.eventType.trim() : "";
  const sourcePage =
    typeof body.sourcePage === "string" ? body.sourcePage.trim().slice(0, 64) : "";
  const rawMessagePreview =
    typeof body.messagePreview === "string"
      ? body.messagePreview.trim().slice(0, 500)
      : "";

  if (!kostId || !VALID_EVENT_TYPES.has(eventType) || !sourcePage) {
    return NextResponse.json(
      { message: "kostId, eventType, dan sourcePage wajib valid." },
      { status: 400 }
    );
  }

  try {
    const kost = await prisma.kost.findUnique({
      where: { id: kostId },
      select: { id: true },
    });

    if (!kost) {
      return NextResponse.json(
        { message: "Kost tidak ditemukan." },
        { status: 404 }
      );
    }

    const created = await prisma.leadClickEvent.create({
      data: {
        kostId: kost.id,
        eventType: eventType as LeadEventType,
        sourcePage,
        messagePreview: rawMessagePreview || null,
      },
      select: { id: true },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (error) {
    console.error("Gagal mencatat event analitik leads:", error);
    return NextResponse.json(
      { message: "Gagal mencatat aktivitas." },
      { status: 500 }
    );
  }
}
