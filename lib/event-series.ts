import type { FoodEvent } from "../types/event";

export function normalizeLocation(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase("en-CA");
}

export function groupUpcomingEvents(
  events: readonly FoodEvent[],
  now: number,
  displayTitle: (title: string) => string,
) {
  const groups = new Map<string, FoodEvent[]>();
  const ordered = [...events].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time) || a.id - b.id);
  for (const event of ordered) {
    const title = normalizeLocation(displayTitle(event.title));
    const building = normalizeLocation(event.building);
    const room = normalizeLocation(event.room ?? "");
    const canGroup = Date.parse(event.start_time) > now && title && building && building !== "location tbd";
    const key = canGroup ? JSON.stringify([title, building, room]) : String(event.id);
    const group = groups.get(key);
    if (group) group.push(event);
    else groups.set(key, [event]);
  }
  return [...groups].map(([key, occurrences]) => ({ key, occurrences }));
}
