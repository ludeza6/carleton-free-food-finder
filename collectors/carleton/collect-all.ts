import type { CollectedEvent, EventSource } from "../types";
import { deduplicateCarletonEvents } from "../deduplication";
import { currentStudentsSources } from "./sources/current-students";
import { engineeringDesignSource } from "./sources/engineering-design";

import { goIssoSource } from "./sources/go-isso";
import { studentExperienceSource } from "./sources/student-experience";
import { createCcssSource } from "./sources/ccss";
import { createCsesSource, cusaBreakfastSource } from "./sources/ical-calendar";
import { sprottSource } from "./sources/sprott";

// Register additional independent Carleton sources here.
export const carletonSources: readonly EventSource[] = [
  ...currentStudentsSources,
  engineeringDesignSource,
  studentExperienceSource,
  goIssoSource,
  sprottSource,
  createCcssSource(),
  cusaBreakfastSource,
];

export function configuredCarletonSources(): readonly EventSource[] {
  const csesFeed = process.env.CSES_ICAL_URL?.trim();
  return csesFeed ? [...carletonSources, createCsesSource(csesFeed)] : carletonSources;
}

export async function collectAllCarletonEvents(
  sources: readonly EventSource[] = configuredCarletonSources(),
  { deduplicate = true } = {},
): Promise<CollectedEvent[]> {
  if (sources.length === 0) {
    return [];
  }

  const results = await Promise.allSettled(
    // Also isolate collectors that throw synchronously before returning a promise.
    sources.map((source) => Promise.resolve().then(() => source.collect())),
  );

  const events: CollectedEvent[] = [];
  let successfulSources = 0;

  results.forEach((result, index) => {
    const source = sources[index];
    if (result.status === "fulfilled") {
      successfulSources++;
      console.log(`${source.name}: collected ${result.value.length} events`);
      events.push(...result.value);
    } else {
      console.error(`${source.name}: collection failed`, result.reason);
    }
  });

  if (successfulSources === 0) {
    throw new Error("All Carleton event sources failed. No ingestion performed.");
  }

  return deduplicate ? deduplicateCarletonEvents(events) : events;
}
