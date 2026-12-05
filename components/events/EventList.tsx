"use client";

import { useMemo, useState } from "react";
import EventCard from "@/components/events/EventCard";
import { eventStatus } from "@/lib/event-time";
import { useLiveClock } from "@/lib/use-live-clock";
import { FoodEvent } from "@/types/event";

type Filter = "NOW" | "TODAY" | "UPCOMING" | "ALL";

type EventListProps = {
  events: FoodEvent[];
  initialNow: number;
};

const FILTERS: {
  value: Filter;
  label: string;
}[] = [
  { value: "NOW", label: "Now" },
  { value: "TODAY", label: "Today" },
  { value: "UPCOMING", label: "Upcoming" },
  { value: "ALL", label: "All" },
];

function isSameOttawaDay(dateString: string, now: number) {
  const eventDate = new Date(dateString);

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });

  return (
    formatter.format(eventDate) ===
    formatter.format(now)
  );
}

export default function EventList({
  events,
  initialNow,
}: EventListProps) {
  const now = useLiveClock(initialNow);
  const [history, setHistory] = useState<FoodEvent[]>([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(false);

  async function loadHistory() {
    setLoadingHistory(true);
    setHistoryError(false);
    try {
      const response = await fetch(`/api/events?history=${historyPage}`, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load event history");
      const page = (await response.json()) as { events: FoodEvent[]; hasMore: boolean };
      setHistory((previous) => [...new Map([...previous, ...page.events].map((event) => [event.id, event])).values()]);
      setHistoryPage(historyPage + 1);
      setHasMore(page.hasMore);
    } catch {
      setHistoryError(true);
    } finally {
      setLoadingHistory(false);
    }
  }
  const [filter, setFilter] =
    useState<Filter>("NOW");

  const filteredEvents = useMemo(() => {
    if (filter === "ALL") return [...events, ...history.filter((past) => !events.some((event) => event.id === past.id))];
    return events.filter((event) => {
      switch (filter) {
        case "NOW":
          return eventStatus(event.start_time, event.end_time, now) === "HAPPENING_NOW";

        case "TODAY":
          return isSameOttawaDay(
            event.start_time, now,
          );

        case "UPCOMING":
          return Date.parse(event.start_time) > now;

      }
    });
  }, [events, filter, history, now]);

  return (
    <div className="mt-7">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {FILTERS.map((option) => {
          const active =
            filter === option.value;

          return (
            <button
              key={option.value}
              type="button"
              onClick={() =>
                setFilter(option.value)
              }
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${
                active
                  ? "border-red-500 bg-red-500 text-white"
                  : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {filteredEvents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 px-6 py-12 text-center">
          <p className="font-medium text-zinc-300">
            No food events found
          </p>

          <p className="mt-2 text-sm text-zinc-500">
            Try another filter or check
            back later.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredEvents.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              now={now}
            />
          ))}
        </div>
      )}
      {filter === "ALL" && hasMore && (
        <div className="mt-4">
          <button type="button" onClick={loadHistory} disabled={loadingHistory}
            className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 disabled:opacity-50">
            {loadingHistory ? "Loading..." : "Load older events"}
          </button>
          {historyError && <p role="alert" className="mt-2 text-sm text-red-300">Could not load older events. Try again.</p>}
        </div>
      )}
    </div>
  );
}