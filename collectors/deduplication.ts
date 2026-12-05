import type { CollectedEvent } from "./types";
import { requiresRegistration } from "./registration";
import { renderedHtmlToText } from "./html-text";

// Exact URLs match the database uniqueness constraint. Preserve the existing
// last-source-wins policy in configured source order, not completion order.
export function deduplicateEventsBySourceUrl(
  events: readonly CollectedEvent[],
): CollectedEvent[] {
  return Array.from(
    new Map(events.map((event) => [event.sourceUrl, event])).values(),
  );
}

function normalizeText(value: string) {
  return value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, " ");
}

type EventIdentity = Pick<CollectedEvent, "title" | "startTime" | "building" | "sourceName">;

export function normalizeEventTitle(title: string, sourceName: string | null): string {
  // These calendar feeds provide entity-encoded titles. Stored rows can predate decoding.
  return sourceName === "Carleton Current Students" ||
    sourceName === "Carleton Varsity" || sourceName === "Carleton Academics"
    ? renderedHtmlToText(title.replace(/</g, "&lt;"))
    : title;
}

export function hasCampusOnlyLocation(building: string | null): boolean {
  return normalizeText(building ?? "") === "carleton university";
}

// Shared cross-source identity component; source checks are applied separately.
// Room is intentionally excluded: publications can omit it or describe it
// differently. This is not a database key.
export function createEventFingerprint(
  event: Pick<CollectedEvent, "title" | "startTime" | "building">,
): string {
  const startTime = event.startTime.trim();
  const timestamp = Date.parse(startTime);
  // Only convert explicitly zoned times to UTC. Unzoned feed values must not
  // acquire the timezone of the machine running the collector.
  const normalizedStart = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(startTime) &&
    Number.isFinite(timestamp)
    ? new Date(timestamp).toISOString()
    : startTime;

  return JSON.stringify([
    normalizeText(event.title),
    normalizedStart,
    normalizeText(event.building ?? ""),
  ]);
}

export function isCrossSourceDuplicate(a: EventIdentity, b: EventIdentity): boolean {
  const comparable = a.sourceName !== b.sourceName &&
    [a, b].every((event) => event.sourceName.startsWith("Carleton ") || event.sourceName.startsWith("Bluesky @")) &&
    Boolean(a.building?.trim() && b.building?.trim()) &&
    [a, b].every((event) => /(?:Z|[+-]\d{2}:?\d{2})$/i.test(event.startTime) &&
      Number.isFinite(Date.parse(event.startTime)));
  if (!comparable) return false;
  const breakfast = [a, b].some((event) => event.sourceName === "Carleton CUSA Breakfast Club");
  const titleForMatch = (event: EventIdentity) => {
    const title = normalizeEventTitle(event.title, event.sourceName);
    return breakfast
      ? title.replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, "")
      : title;
  };

  // Official calendars sometimes give only the campus while another names the building.
  const campusOnly = a.sourceName.startsWith("Carleton ") && b.sourceName.startsWith("Carleton ") &&
    (hasCampusOnlyLocation(a.building) || hasCampusOnlyLocation(b.building));
  const fingerprint = (event: EventIdentity) => createEventFingerprint({
    ...event,
    title: titleForMatch(event),
    building: campusOnly ? null : event.building,
  });
  return fingerprint(a) === fingerprint(b);
}

export function deduplicateCarletonEvents(events: readonly CollectedEvent[]): CollectedEvent[] {
  const unique: CollectedEvent[] = [];
  for (const event of deduplicateEventsBySourceUrl(events)) {
    const index = unique.findIndex((prior) => isCrossSourceDuplicate(prior, event));
    if (index === -1) {
      unique.push(event);
    } else if (event.registrationRequired || requiresRegistration(event.description)) {
      unique[index] = { ...unique[index], registrationRequired: true };
    }
  }
  return unique;
}

// Generic name; retain the original export for official-source callers.
export const deduplicateEvents = deduplicateCarletonEvents;
