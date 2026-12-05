import { createHash } from "node:crypto";
import ical, { type ParameterValue } from "node-ical";
import { eventEndTime } from "../../../lib/event-time";
import { renderedHtmlToText } from "../../html-text";
import type { CollectedEvent, EventSource } from "../../types";
import { fetchPublicText } from "./public-calendar-fetch";
import type { CalendarDependencies } from "./wordpress-calendar";

const DAY_MS = 86_400_000;
const CUSA_CALENDAR = "c_c139f17cb690d74aadb9205a3cc8bd3731294220f95dc376a39233edfaf31ab4@group.calendar.google.com";
const BREAKFAST = /\b(?:free breakfast (?:club|buffet)|breakfast club|buffet breakfast|pancake breakfast)\b/i;

type CalendarConfig = {
  name: string;
  feedUrl: string;
  calendarPage: string;
  breakfastOnly?: boolean;
};

function text(value?: ParameterValue) {
  return renderedHtmlToText(typeof value === "string" ? value : value?.val ?? "");
}

export function parseIcalEvents(body: string, config: Omit<CalendarConfig, "feedUrl">, now: number): CollectedEvent[] {
  const calendar = ical.sync.parseICS(body);
  if (!calendar.vcalendar || !/END:VCALENDAR\s*$/i.test(body)) throw new Error("Invalid iCalendar response");
  const events: CollectedEvent[] = [];
  const horizon = now + 45 * DAY_MS;
  for (const component of Object.values(calendar)) {
    if (component?.type !== "VEVENT" || !component.uid || !component.start ||
      component.status === "CANCELLED" || component.class === "PRIVATE" ||
      component.class === "CONFIDENTIAL") continue;
    if (config.breakfastOnly && !BREAKFAST.test(text(component.summary))) continue;
    const instances = ical.expandRecurringEvent(component, {
      from: new Date(now - DAY_MS), to: new Date(horizon), expandOngoing: true,
    });
    for (const instance of instances) {
      const { event } = instance;
      if (instance.isFullDay || event.status === "CANCELLED" ||
        event.class === "PRIVATE" || event.class === "CONFIDENTIAL") continue;
      const title = text(instance.summary);
      if (!title || (config.breakfastOnly && !BREAKFAST.test(title))) continue;
      const startTime = instance.start.toISOString();
      const endTime = instance.end > instance.start ? instance.end.toISOString() : null;
      if (eventEndTime(startTime, endTime) < now || +instance.start > horizon) continue;
      const location = text(event.location);
      const building = /\bthe wing\b/i.test(location) ? "The Wing"
        : /\bollie[’']?s\b/i.test(location) ? "Ollie's Pub and Patio" : location || null;
      // Keep a stable source key for each occurrence, even if a recurring event moves.
      const key = createHash("sha256").update(`${component.uid}/${event.recurrenceid?.toISOString() ??
        (instance.isRecurring ? startTime : "")}`).digest("hex").slice(0, 24);
      const sourceUrl = new URL(config.calendarPage);
      sourceUrl.hash = `event-${key}`;
      events.push({
        title, startTime, endTime, building, room: null, sourceName: config.name,
        description: text(event.description) || null, sourceUrl: sourceUrl.href,
      });
    }
  }
  return events;
}

export function createIcalSource(config: CalendarConfig, dependencies?: CalendarDependencies): EventSource {
  return {
    name: config.name,
    async collect() {
      if (new URL(config.feedUrl).protocol !== "https:") throw new Error("Calendar feed must use HTTPS");
      const body = await fetchPublicText(config.feedUrl, dependencies);
      return parseIcalEvents(body, config, (dependencies?.now ?? Date.now)());
    },
  };
}

export const cusaBreakfastSource = createIcalSource({
  name: "Carleton CUSA Breakfast Club",
  feedUrl: `https://calendar.google.com/calendar/ical/${encodeURIComponent(CUSA_CALENDAR)}/public/basic.ics`,
  calendarPage: "https://www.cusaonline.ca/events/",
  breakfastOnly: true,
});

export function createCsesSource(feedUrl: string, dependencies?: CalendarDependencies) {
  return createIcalSource({
    name: "Carleton Student Engineering Society",
    calendarPage: "https://www.mycses.ca/calendar",
    feedUrl,
  }, dependencies);
}
