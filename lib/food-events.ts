import { hasCampusOnlyLocation, isCrossSourceDuplicate, normalizeEventTitle } from "../collectors/deduplication";
import type { FoodEvent } from "../types/event";

export function prepareFoodEvents(events: readonly FoodEvent[]): FoodEvent[] {
  const unique: FoodEvent[] = [];
  const identities: Parameters<typeof isCrossSourceDuplicate>[0][] = [];

  for (const row of events) {
    const identity = {
      title: row.title,
      startTime: row.start_time,
      building: row.building,
      sourceName: row.source_name ?? "",
    };
    const event = { ...row, title: normalizeEventTitle(row.title, row.source_name) };
    const index = identities.findIndex((prior) => isCrossSourceDuplicate(prior, identity));
    if (index === -1) {
      unique.push(event);
      identities.push(identity);
    } else if (hasCampusOnlyLocation(unique[index].building) && !hasCampusOnlyLocation(event.building)) {
      unique[index] = event;
      identities[index] = identity;
    }
  }

  return unique;
}
