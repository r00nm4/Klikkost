export type LeadEventType =
  | "WHATSAPP_CLICK"
  | "VERIFIED_SPOTLIGHT_CLICK"
  | "DETAIL_VIEW";

export interface TrackLeadEventInput {
  kostId: string;
  eventType: LeadEventType;
  sourcePage: string;
  messagePreview?: string;
}

/**
 * Mengirim event analitik klik leads/iklan secara non-blocking ke server.
 */
export function trackLeadEvent(payload: TrackLeadEventInput): void {
  if (typeof window === "undefined" || !payload.kostId) return;

  try {
    void fetch("/api/analytics/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {
      // Abaikan error jaringan agar tidak mengganggu alur klik ke WhatsApp/halaman detail.
    });
  } catch {
    // Abaikan jika browser membatasi fetch saat unload.
  }
}
