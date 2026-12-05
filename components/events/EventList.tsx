"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown } from "pixelarticons/react";
import { eventStatus } from "@/lib/event-time";
import type { FoodEvent } from "@/types/event";
import EventCard from "./EventCard";
import { groupUpcomingEvents, normalizeLocation } from "@/lib/event-series";
import { cleanFeedText } from "@/components/radar/PixelFoodSprites";

const filters = ["Now", "Today", "Upcoming", "All"] as const;
const ottawaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", dateStyle: "short" });

export default function EventList({ events, now, building }: { events: FoodEvent[]; now: number; building: string }) {
  const [filter, setFilter] = useState<typeof filters[number]>("Upcoming");
  const [history, setHistory] = useState<FoodEvent[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function loadHistory() {
    setLoading(true);
    setError(false);
    try {
      const response = await fetch(`/api/events?history=${historyPage}`, { cache: "no-store" });
      if (!response.ok) throw new Error("History request failed");
      const page = await response.json() as { events: FoodEvent[]; hasMore: boolean };
      setHistory((previous) => [...new Map([...previous, ...page.events].map((event) => [event.id, event])).values()]);
      setHistoryPage((previous) => previous + 1);
      setHasMore(page.hasMore);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const today = ottawaDay.format(now);
  const candidates = filter === "All"
    ? [...new Map([...history, ...events].map((event) => [event.id, event])).values()].sort((a, b) => Date.parse(a.start_time) - Date.parse(b.start_time))
    : events;
  const visible = candidates.filter((event) => {
    if (building && normalizeLocation(event.building) !== building) return false;
    if (filter === "Now") return eventStatus(event.start_time, event.end_time, now) === "HAPPENING_NOW";
    if (filter === "Today") return ottawaDay.format(new Date(event.start_time)) === today;
    if (filter === "Upcoming") return Date.parse(event.start_time) > now;
    return true;
  });

  const groups = groupUpcomingEvents(visible, now, cleanFeedText);

  return <>
    <div className="radar-tabs" role="group" aria-label="Event time">
      {filters.map((option) => <button key={option} type="button" aria-pressed={filter === option} onClick={() => setFilter(option)}>
        {filter === option && <motion.span className="radar-filter-glow" layoutId="activeTab" />}
        <span>{option}</span>
      </button>)}
    </div>
    {visible.length === 0 && <p className="radar-empty">No {filter === "Upcoming" ? "upcoming " : ""}events{building ? " in this building" : ""}{filter === "Now" ? " right now" : filter === "Today" ? " today" : ""}.</p>}
    <div className="radar-feed" key={`${filter}:${building}`}>
      {groups.map(({ key, occurrences }, index) => <motion.div key={key} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 420, damping: 32, delay: Math.min(index, 10) * 0.03 }}>
        <EventCard occurrences={occurrences} now={now} />
      </motion.div>)}
    </div>
    {filter === "All" && hasMore && <button type="button" className="radar-control radar-history" onClick={loadHistory} disabled={loading}>
      <ChevronDown width={16} height={16} aria-hidden="true" />{loading ? "Loading..." : "Load older events"}
    </button>}
    {filter === "All" && error && <p className="radar-error" role="alert">Could not load older events. Try again.</p>}
  </>;
}
