// Wix Events (wix-events) — upcoming events feed for the /events page.
//
// Events live in the Wix Events business solution and are queried live at
// request time via the @wix/events SDK (`wixEventsV2.queryEvents`), elevated
// to app identity for permission safety — the same idiom the CMS pages use.
//
// The Wix Events app ships dormant: until it is enabled in the dashboard
// (Add Apps → Wix Events) the query returns WIX_EVENTS_APP_NOT_INSTALLED and
// there are simply no events yet. Rather than render an empty page, we fall
// back to a curated set of on-brand example events (the same "never blank"
// approach as About/FAQ). The moment the app is enabled and real events are
// published, they flow through automatically and the fallbacks disappear.

import { wixEventsV2 } from "@wix/events";
import { auth } from "@wix/essentials";
import { resolveWixImageUrl } from "./wix-image";

// Rotating candy-bright banner colors for cards without a Wix image. Literal
// brand hexes (see DESIGN.md) so the gradients stay on-palette regardless of
// which token names Tailwind exposes.
const BANNER_THEMES = ["pink", "blue", "yellow"] as const;
type BannerTheme = (typeof BANNER_THEMES)[number];

export interface EventView {
  id: string;
  title: string;
  slug?: string;
  shortDescription: string;
  location: string;
  dateBadgeMonth: string; // e.g. "JUL"
  dateBadgeDay: string; // e.g. "26"
  dateLabel: string; // e.g. "Sat, Jul 26"
  timeLabel: string; // e.g. "11:00 AM"
  startISO?: string; // machine-readable, for <time datetime>
  imageUrl: string | null;
  emoji: string;
  theme: BannerTheme;
  eventPageUrl?: string;
  isFallback: boolean;
}

// Minimal shape we read off the SDK's Event object (kept loose on purpose so
// the util does not fight the SDK's very wide generated types).
interface RawEvent {
  _id?: string;
  title?: string | null;
  slug?: string;
  shortDescription?: string | null;
  mainImage?: string;
  eventPageUrl?: string;
  location?: {
    name?: string | null;
    type?: string;
    locationTbd?: boolean | null;
    address?: { city?: string | null };
  };
  dateAndTimeSettings?: {
    dateAndTimeTbd?: boolean | null;
    startDate?: Date | string | null;
    timeZoneId?: string | null;
  };
}

function toDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function safeFormat(
  date: Date,
  options: Intl.DateTimeFormatOptions,
  timeZone?: string | null,
): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      ...options,
      ...(timeZone ? { timeZone } : {}),
    }).format(date);
  } catch {
    // Bad/unknown IANA zone → format in the server's local zone instead.
    return new Intl.DateTimeFormat("en-US", options).format(date);
  }
}

function formatLocation(loc: RawEvent["location"]): string {
  if (!loc) return "Location to be announced";
  if (loc.type === "ONLINE") return loc.name || "Online event";
  if (loc.locationTbd) return loc.name || "Location to be announced";
  const parts = [loc.name, loc.address?.city].filter(Boolean) as string[];
  return parts.join(" · ") || "Location to be announced";
}

function toView(raw: RawEvent, index: number): EventView {
  const start = raw.dateAndTimeSettings?.dateAndTimeTbd
    ? null
    : toDate(raw.dateAndTimeSettings?.startDate);
  const tz = raw.dateAndTimeSettings?.timeZoneId ?? undefined;

  return {
    id: raw._id ?? `event-${index}`,
    title: raw.title ?? "Untitled event",
    slug: raw.slug,
    shortDescription: raw.shortDescription ?? "",
    location: formatLocation(raw.location),
    dateBadgeMonth: start ? safeFormat(start, { month: "short" }, tz).toUpperCase() : "TBA",
    dateBadgeDay: start ? safeFormat(start, { day: "numeric" }, tz) : "",
    dateLabel: start
      ? safeFormat(start, { weekday: "short", month: "short", day: "numeric" }, tz)
      : "Date to be announced",
    timeLabel: start ? safeFormat(start, { hour: "numeric", minute: "2-digit" }, tz) : "",
    startISO: start ? start.toISOString() : undefined,
    imageUrl: resolveWixImageUrl(raw.mainImage, 800, 520),
    emoji: "🐉",
    theme: BANNER_THEMES[index % BANNER_THEMES.length],
    eventPageUrl: raw.eventPageUrl,
    isFallback: false,
  };
}

export interface UpcomingEvents {
  events: EventView[];
  isFallback: boolean;
}

// Query published, upcoming events sorted soonest-first. Guarded so an
// uninstalled app / permission hiccup / network blip never throws mid-SSR —
// callers get the curated fallback instead.
export async function getUpcomingEvents(): Promise<UpcomingEvents> {
  try {
    const elevatedQuery = auth.elevate(wixEventsV2.queryEvents);
    const { items } = await elevatedQuery({ fields: ["DETAILS", "URLS"] })
      .eq("status", "UPCOMING")
      .ascending("dateAndTimeSettings.startDate")
      .limit(50)
      .find();

    if (Array.isArray(items) && items.length > 0) {
      return { events: items.map((e, i) => toView(e as RawEvent, i)), isFallback: false };
    }
  } catch (err) {
    console.error("[events] queryEvents failed (app may be disabled):", err);
  }
  return { events: buildFallbackEvents(), isFallback: true };
}

// ── Curated example events ──────────────────────────────────────────────────
// On-brand placeholders so /events is lively before the Wix Events app is
// enabled. Dates are computed as offsets from "now" so they always read as
// upcoming, and each ties back to a real dragon family (Fire Puffs, Sky
// Dragons, Sparkle Dragons) sold in the store.
interface FallbackSeed {
  title: string;
  shortDescription: string;
  location: string;
  dayOffset: number;
  hour: number;
  minute: number;
  emoji: string;
  theme: BannerTheme;
}

const FALLBACK_SEEDS: FallbackSeed[] = [
  {
    title: "Dragon Beauty Contest",
    shortDescription:
      "Sparkle grooming, scale-shine styling, and rainbow rosettes for the most dazzling little dragon of the day.",
    location: "Rainbow Meadow Pavilion",
    dayOffset: 12,
    hour: 11,
    minute: 0,
    emoji: "🏆",
    theme: "pink",
  },
  {
    title: "Hatchling Adoption Day",
    shortDescription:
      "Meet our newest baby dragons nose-to-nose and find the buddy whose heart matches yours.",
    location: "Dragon Buddies Nest HQ",
    dayOffset: 19,
    hour: 10,
    minute: 0,
    emoji: "🐣",
    theme: "blue",
  },
  {
    title: "Dragon Food Fair",
    shortDescription:
      "Taste rainbow berries, marshmallow moss, and fizzy nectar — the yummy snacks every little dragon adores.",
    location: "Sunny Berry Orchard",
    dayOffset: 26,
    hour: 12,
    minute: 0,
    emoji: "🫐",
    theme: "yellow",
  },
  {
    title: "Sky Dragon Flight School",
    shortDescription:
      "Beginner flying lessons and cloud-hopping games for young keepers and their whooshing Sky Dragons.",
    location: "Cloudtop Flight Field",
    dayOffset: 33,
    hour: 9,
    minute: 30,
    emoji: "☁️",
    theme: "blue",
  },
  {
    title: "Sparkle Night Glow Party",
    shortDescription:
      "An after-dark celebration where Sparkle Dragons shimmer and the whole grove twinkles with magic.",
    location: "Starlight Grove",
    dayOffset: 40,
    hour: 18,
    minute: 30,
    emoji: "✨",
    theme: "pink",
  },
  {
    title: "Fire Puff Toasting Picnic",
    shortDescription:
      "Cozy campfire cuddles and gooey marshmallow treats with our warm, snuggly little Fire Puffs.",
    location: "Ember Campgrounds",
    dayOffset: 47,
    hour: 16,
    minute: 0,
    emoji: "🔥",
    theme: "yellow",
  },
];

function buildFallbackEvents(): EventView[] {
  const now = new Date();
  return FALLBACK_SEEDS.map((seed, index) => {
    const start = new Date(now);
    start.setDate(start.getDate() + seed.dayOffset);
    start.setHours(seed.hour, seed.minute, 0, 0);

    return {
      id: `fallback-${index}`,
      title: seed.title,
      shortDescription: seed.shortDescription,
      location: seed.location,
      dateBadgeMonth: safeFormat(start, { month: "short" }).toUpperCase(),
      dateBadgeDay: safeFormat(start, { day: "numeric" }),
      dateLabel: safeFormat(start, { weekday: "short", month: "short", day: "numeric" }),
      timeLabel: safeFormat(start, { hour: "numeric", minute: "2-digit" }),
      startISO: start.toISOString(),
      imageUrl: null,
      emoji: seed.emoji,
      theme: seed.theme,
      eventPageUrl: undefined,
      isFallback: true,
    };
  });
}
