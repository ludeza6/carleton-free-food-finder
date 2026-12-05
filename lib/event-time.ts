export const UNKNOWN_EVENT_DURATION_MS = 2 * 60 * 60 * 1000;
// Covers the current Toronto calendar day even on the 25-hour DST transition.
export const RECENT_EVENT_WINDOW_MS = 26 * 60 * 60 * 1000;

export function eventEndTime(start: string, end: string | null): number {
  return end ? Date.parse(end) : Date.parse(start) + UNKNOWN_EVENT_DURATION_MS;
}

export function eventStatus(start: string, end: string | null, now: number) {
  if (now < Date.parse(start)) return "UPCOMING";
  return now <= eventEndTime(start, end) ? "HAPPENING_NOW" : "ENDED";
}
