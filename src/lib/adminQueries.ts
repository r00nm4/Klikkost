import "server-only";
import {
  KostTier,
  LeadEventType,
  OwnerVerificationStatus,
  PublishStatus,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";

function buildTrendSeries(dates: Date[], days: number, nowMs: number) {
  const formatterKey = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const formatterLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: days <= 7 ? "short" : undefined,
    day: days > 7 ? "numeric" : undefined,
    month: days > 7 ? "short" : undefined,
    timeZone: "Asia/Jakarta",
  });

  const countsByDay = new Map<string, number>();
  for (const date of dates) {
    const key = formatterKey.format(date);
    countsByDay.set(key, (countsByDay.get(key) ?? 0) + 1);
  }

  const series: { label: string; count: number }[] = [];
  for (let offset = days - 1; offset >= 0; offset--) {
    const d = new Date(nowMs - offset * 24 * 60 * 60 * 1000);
    const key = formatterKey.format(d);
    const rawLabel = formatterLabel.format(d);
    const label = rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1);
    series.push({
      label,
      count: countsByDay.get(key) ?? 0,
    });
  }

  return series;
}

export async function getAdminOverviewData() {
  const nowMs = Date.now();
  const sevenDaysAgo = new Date(nowMs - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(nowMs - 30 * 24 * 60 * 60 * 1000);

  const [
    totalKostCount,
    verifiedCount,
    regularCount,
    pendingOwnerCount,
    pendingReviewCount,
    pendingOwners,
    pendingReviewKosts,
    topKosts,
    recentKostDates,
    totalWaClicks,
    waClicks7d,
    totalVerifiedClicks,
    verifiedClicks7d,
    totalDetailViews,
    clickGroups,
  ] = await Promise.all([
    prisma.kost.count(),
    prisma.kost.count({ where: { tier: KostTier.VERIFIED } }),
    prisma.kost.count({ where: { tier: KostTier.REGULER } }),
    prisma.user.count({
      where: {
        role: "OWNER",
        verificationStatus: OwnerVerificationStatus.PENDING,
      },
    }),
    prisma.kost.count({
      where: { publishStatus: PublishStatus.PENDING_REVIEW },
    }),
    prisma.user.findMany({
      where: {
        role: "OWNER",
        verificationStatus: OwnerVerificationStatus.PENDING,
      },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        fullName: true,
        email: true,
        phoneWhatsApp: true,
        createdAt: true,
      },
    }),
    prisma.kost.findMany({
      where: { publishStatus: PublishStatus.PENDING_REVIEW },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        ownerName: true,
        area: true,
        createdAt: true,
      },
    }),
    prisma.kost.findMany({
      where: { publishStatus: PublishStatus.PUBLISHED },
      orderBy: [{ availableRooms: "desc" }, { name: "asc" }],
      take: 4,
      select: {
        id: true,
        name: true,
        area: true,
        availableRooms: true,
        roomTypes: {
          take: 1,
          select: { totalRooms: true },
        },
      },
    }),
    prisma.kost.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    }),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.WHATSAPP_CLICK },
    }),
    prisma.leadClickEvent.count({
      where: {
        eventType: LeadEventType.WHATSAPP_CLICK,
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.VERIFIED_SPOTLIGHT_CLICK },
    }),
    prisma.leadClickEvent.count({
      where: {
        eventType: LeadEventType.VERIFIED_SPOTLIGHT_CLICK,
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.DETAIL_VIEW },
    }),
    prisma.leadClickEvent.groupBy({
      by: ["kostId", "eventType"],
      _count: { _all: true },
    }),
  ]);

  const statsByKost = new Map<
    string,
    {
      waClicks: number;
      verifiedClicks: number;
      detailViews: number;
      totalClicks: number;
    }
  >();

  for (const row of clickGroups) {
    const current = statsByKost.get(row.kostId) ?? {
      waClicks: 0,
      verifiedClicks: 0,
      detailViews: 0,
      totalClicks: 0,
    };
    const count = row._count._all;
    if (row.eventType === LeadEventType.WHATSAPP_CLICK) {
      current.waClicks += count;
    } else if (row.eventType === LeadEventType.VERIFIED_SPOTLIGHT_CLICK) {
      current.verifiedClicks += count;
    } else if (row.eventType === LeadEventType.DETAIL_VIEW) {
      current.detailViews += count;
    }
    current.totalClicks += count;
    statsByKost.set(row.kostId, current);
  }

  const rankedKostIds = [...statsByKost.entries()]
    .sort((a, b) => {
      if (b[1].totalClicks !== a[1].totalClicks) {
        return b[1].totalClicks - a[1].totalClicks;
      }
      return b[1].waClicks - a[1].waClicks;
    })
    .slice(0, 5)
    .map(([kostId]) => kostId);

  const rankedKostRows = rankedKostIds.length
    ? await prisma.kost.findMany({
        where: { id: { in: rankedKostIds } },
        select: {
          id: true,
          name: true,
          slug: true,
          area: true,
          tier: true,
          ownerName: true,
        },
      })
    : [];

  const kostMetaMap = new Map(rankedKostRows.map((k) => [k.id, k]));

  const topClickedKosts = rankedKostIds
    .map((kostId) => {
      const meta = kostMetaMap.get(kostId);
      const counts = statsByKost.get(kostId);
      if (!meta || !counts) return null;
      return {
        id: meta.id,
        name: meta.name,
        slug: meta.slug,
        area: meta.area,
        tier: meta.tier,
        ownerName: meta.ownerName,
        waClicks: counts.waClicks,
        verifiedClicks: counts.verifiedClicks,
        detailViews: counts.detailViews,
        totalClicks: counts.totalClicks,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const dates = recentKostDates.map((item) => item.createdAt);

  return {
    totalKostCount,
    verifiedCount,
    regularCount,
    pendingOwnerCount,
    pendingReviewCount,
    totalWaClicks,
    waClicks7d,
    totalVerifiedClicks,
    verifiedClicks7d,
    totalDetailViews,
    topClickedKosts,
    pendingOwners: pendingOwners.map((owner) => ({
      ...owner,
      createdAt: owner.createdAt.toISOString(),
    })),
    pendingReviewKosts: pendingReviewKosts.map((kost) => ({
      ...kost,
      createdAt: kost.createdAt.toISOString(),
    })),
    topRooms: topKosts.map((k) => ({
      id: k.id,
      name: "Kamar Tersedia",
      availableRooms: k.availableRooms,
      totalRooms: Math.max(k.availableRooms, k.roomTypes[0]?.totalRooms ?? 8),
      kostName: k.name,
      area: k.area,
    })),
    series7: buildTrendSeries(dates, 7, nowMs),
    series30: buildTrendSeries(dates, 30, nowMs),
  };
}

export async function getAdminLeadAnalyticsData() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    events,
    totalEvents,
    waClicks,
    waClicks7d,
    verifiedClicks,
    verifiedClicks7d,
    detailViews,
  ] = await Promise.all([
    prisma.leadClickEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 300,
      include: {
        kost: {
          select: {
            id: true,
            slug: true,
            name: true,
            area: true,
            tier: true,
            address: true,
            ownerName: true,
            ownerWhatsapp: true,
          },
        },
      },
    }),
    prisma.leadClickEvent.count(),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.WHATSAPP_CLICK },
    }),
    prisma.leadClickEvent.count({
      where: {
        eventType: LeadEventType.WHATSAPP_CLICK,
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.VERIFIED_SPOTLIGHT_CLICK },
    }),
    prisma.leadClickEvent.count({
      where: {
        eventType: LeadEventType.VERIFIED_SPOTLIGHT_CLICK,
        createdAt: { gte: sevenDaysAgo },
      },
    }),
    prisma.leadClickEvent.count({
      where: { eventType: LeadEventType.DETAIL_VIEW },
    }),
  ]);

  return {
    summary: {
      totalEvents,
      waClicks,
      waClicks7d,
      verifiedClicks,
      verifiedClicks7d,
      detailViews,
    },
    events: events.map((event) => ({
      id: event.id,
      kostId: event.kostId,
      eventType: event.eventType,
      sourcePage: event.sourcePage,
      messagePreview: event.messagePreview,
      createdAt: event.createdAt.toISOString(),
      kost: event.kost,
    })),
  };
}
