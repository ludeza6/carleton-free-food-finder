import { DomUtils, parseDocument } from "htmlparser2";
import { eventEndTime, UNKNOWN_EVENT_DURATION_MS } from "../../../lib/event-time";
import type { CollectedEvent, EventSource } from "../../types";
import { parseTorontoDateTime, type CalendarDependencies } from "./wordpress-calendar";
import { fetchPublicText } from "./public-calendar-fetch";

const INDEX = "https://ccss.carleton.ca/events/";
const SOURCE = "Carleton Computer Science Society";
const EVENT_PATH = /^\/events\/\d{4}-\d{4}\/(\d{4}-\d{2}-\d{2})-[a-z0-9-]+\/$/;
const ottawaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto", year: "numeric", month: "2-digit", day: "2-digit" });

function localTime(day: string, hour: string, minutes: string | undefined, meridiem: string) {
  const h = Number(hour);
  if (h < 1 || h > 12) throw new Error("Invalid CCSS clock hour");
  const militaryHour = h % 12 + (meridiem === "PM" ? 12 : 0);
  return parseTorontoDateTime(`${day} ${String(militaryHour).padStart(2, "0")}:${minutes ?? "00"}:00`);
}

export function parseCcssEvent(html: string, url: string): CollectedEvent | null {
  const day = EVENT_PATH.exec(new URL(url).pathname)?.[1];
  if (!day) return null;
  const doc = parseDocument(html);
  const hasClass = (value: string | undefined, name: string) => value?.split(/\s+/).includes(name) ?? false;
  const details = DomUtils.findOne((el) => hasClass(el.attribs.class, "event_container_content"), doc.children);
  if (!details) throw new Error("Missing CCSS event details");
  const titleNode = DomUtils.findOne((el) => el.name === "h2", details.children);
  const timeNode = DomUtils.findOne((el) => hasClass(el.attribs.class, "event-time"), details.children);
  const title = titleNode && DomUtils.textContent(titleNode).trim();
  const time = timeNode && DomUtils.textContent(timeNode).trim();
  const match = time && /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?(?:\s*[-–]\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?)?(?:\s+E[DS]T)?$/i.exec(time);
  if (!title || !match) return null;
  const [, hour, minutes, firstPeriod, endHour, endMinutes, secondPeriod] = match;
  const startPeriod = (firstPeriod ?? secondPeriod)?.toUpperCase();
  if (!startPeriod) return null;
  const startTime = localTime(day, hour, minutes, startPeriod);
  let endTime = endHour ? localTime(day, endHour, endMinutes, (secondPeriod ?? startPeriod).toUpperCase()) : null;
  if (endTime && endTime <= startTime && !firstPeriod && secondPeriod) {
    const earlier = localTime(day, hour, minutes, startPeriod === "PM" ? "AM" : "PM");
    if (earlier < endTime) return toEvent(earlier, endTime);
  }
  if (endTime && endTime <= startTime) endTime = null;
  return toEvent(startTime, endTime);

  function toEvent(start: string, end: string | null): CollectedEvent {
    const description = DomUtils.findAll((el) => el.name === "p", details!.children)
      .map((el) => DomUtils.textContent(el).trim()).filter(Boolean).join(" ");
    const locationLabel = DomUtils.findOne((el) => hasClass(el.attribs.class, "event-subtitle") &&
      DomUtils.textContent(el).trim() === "LOCATION", details!.children);
    const location = locationLabel?.next && DomUtils.textContent(locationLabel.next).trim() ||
      (locationLabel?.parent && DomUtils.textContent(locationLabel.parent).replace(/^LOCATION\s*/, "").trim()) || "";
    const room = /^(.*?)\s+([A-Z]?\d{2,}[A-Z]?)$/i.exec(location);
    const building = room?.[1] ?? (location || null);
    return { title: title!, description: description || null, startTime: start, endTime: end,
      building: building === "Herzberg" ? "Herzberg Laboratories" : building,
      room: room?.[2] ?? null, sourceName: SOURCE, sourceUrl: url };
  }
}

export function createCcssSource(dependencies?: CalendarDependencies): EventSource {
  return {
    name: SOURCE,
    async collect() {
      const now = (dependencies?.now ?? Date.now)();
      const html = await fetchPublicText(INDEX, dependencies);
      const doc = parseDocument(html);
      const links = new Set<string>();
      const cutoff = ottawaDay.format(now - UNKNOWN_EVENT_DURATION_MS);
      const anchors = DomUtils.findAll((el) => el.name === "a" && Boolean(el.attribs.href), doc.children);
      let hasEvents = false;
      for (const anchor of anchors) {
        let url: URL;
        try { url = new URL(anchor.attribs.href, INDEX); } catch { continue; }
        const day = EVENT_PATH.exec(url.pathname)?.[1];
        if (url.origin !== new URL(INDEX).origin || !day) continue;
        hasEvents = true;
        if (day >= cutoff) links.add(url.origin + url.pathname);
      }
      if (!hasEvents) throw new Error("CCSS event index has no recognizable event links");
      const events: CollectedEvent[] = [];
      const urls = [...links].sort().slice(0, 40);
      let successes = 0;
      for (let offset = 0; offset < urls.length; offset += 4) {
        const results = await Promise.allSettled(urls.slice(offset, offset + 4).map(async (url) =>
          parseCcssEvent(await fetchPublicText(url, dependencies), url)));
        results.forEach((result) => {
          if (result.status === "rejected") console.warn(SOURCE, result.reason);
          else {
            successes++;
            const event = result.value;
            if (event && eventEndTime(event.startTime, event.endTime) >= now) events.push(event);
          }
        });
      }
      if (urls.length && !successes) throw new Error("All CCSS event details failed");
      return events;
    },
  };
}
