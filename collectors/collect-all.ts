import { configuredCarletonSources, collectAllCarletonEvents } from "./carleton/collect-all";
import { collectAllSocialEvents } from "./social/collect-all";
import { createBlueskySources } from "./social/sources/bluesky";
import type { EventSource } from "./types";

export async function collectAllEventSources(
  official: readonly EventSource[] = configuredCarletonSources(),
  social: readonly EventSource[] = createBlueskySources(),
) {
  // Ingestion classifies first so a cross-post without food details cannot hide one that has them.
  const [officialEvents, socialEvents] = await Promise.all([
    collectAllCarletonEvents(official, { deduplicate: false }), collectAllSocialEvents(social),
  ]);
  return [...officialEvents, ...socialEvents];
}
