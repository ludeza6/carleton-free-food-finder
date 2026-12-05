import { hasCampusOnlyLocation, isCrossSourceDuplicate, normalizeEventTitle } from "../collectors/deduplication";
import { requiresRegistration } from "../collectors/registration";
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
    const event = {
      ...row,
      title: normalizeEventTitle(row.title, row.source_name),
      registration_required: row.registration_required || requiresRegistration(row.description),
    };
    const index = identities.findIndex((prior) => isCrossSourceDuplicate(prior, identity));
    if (index === -1) {
      unique.push(event);
      identities.push(identity);
    } else {
      const prior = unique[index];
      if (hasCampusOnlyLocation(prior.building) && !hasCampusOnlyLocation(event.building)) {
        unique[index] = { ...event, registration_required: prior.registration_required || event.registration_required };
        identities[index] = identity;
      } else if (event.registration_required) {
        unique[index] = { ...prior, registration_required: true };
      }
    }
  }

  return unique;
}
