import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyFoodEvent } from "../food-detector";
import { collectAllEventSources } from "../collect-all";
import { deduplicateEvents, isCrossSourceDuplicate } from "../deduplication";
import { createCcssSource } from "./sources/ccss";
import { createCsesSource, parseIcalEvents } from "./sources/ical-calendar";
import { carletonSources } from "./collect-all";

const path = "/events/2026-2027/2026-10-21-halloween-social/";
const html = `<div class="event_container_content">
  <div><h2>Halloween Social</h2><p>Games and free snacks!</p></div>
  <div><div class="event-subtitle">START TIME</div><div class="event-time">6:00 - 8:00 PM EST</div></div>
  <div><div class="event-subtitle">LOCATION</div><a><button>Herzberg 4155</button></a></div>
</div>`;

test("CCSS finds dated detail pages, interprets Ottawa time and retains a food-bearing cross-post", async () => {
  const requested: string[] = [];
  const ccss = createCcssSource({
    now: () => Date.parse("2026-10-20T12:00:00Z"),
    sleep: async () => {},
    fetch: async (input) => {
      const url = new URL(String(input));
      requested.push(url.href);
      return new Response(url.pathname === "/events/"
        ? `<a href="${path}">Event</a><a href="${path}#poster">Duplicate</a>
          <a href="https://example.test${path}">External</a>
          <a href="/events/2026-2027/2026-09-13-archive/">Past</a>`
        : html);
    },
  });
  const [event] = await ccss.collect();
  assert.equal(requested.length, 2);
  assert.equal(event.startTime, "2026-10-21T22:00:00.000Z");
  assert.equal(event.endTime, "2026-10-22T00:00:00.000Z");
  assert.equal(event.building, "Herzberg Laboratories");
  assert.equal(event.room, "4155");
  assert.equal(classifyFoodEvent(event).isFree, true);
  const crossPost = { ...event, sourceName: "Carleton Current Students",
    sourceUrl: "https://students.carleton.ca/events/halloween/", description: null };
  const all = await collectAllEventSources([{ name: crossPost.sourceName, collect: async () => [crossPost] }, ccss], []);
  assert.deepEqual(deduplicateEvents(all.filter((candidate) => classifyFoodEvent(candidate).isFree)), [event]);
  assert.deepEqual(deduplicateEvents([crossPost, event]), [crossPost]);
});

const ics = [
  "BEGIN:VCALENDAR", "VERSION:2.0", "BEGIN:VEVENT", "UID:breakfast@example.test",
  "SUMMARY:Free Breakfast Club 🍎", "LOCATION:The Wing", "DESCRIPTION:Free breakfast for all students.",
  "DTSTART;TZID=America/Toronto:20261026T083000", "DTEND;TZID=America/Toronto:20261026T110000",
  "RRULE:FREQ=WEEKLY;COUNT=4", "EXDATE;TZID=America/Toronto:20261102T083000", "END:VEVENT",
  "BEGIN:VEVENT", "UID:other", "SUMMARY:Pizza Party", "DTSTART:20261101T140000Z",
  "DESCRIPTION:Free pizza", "END:VEVENT",
  "BEGIN:VEVENT", "UID:cancelled", "SUMMARY:Free Breakfast Buffet", "DTSTART:20261101T140000Z",
  "STATUS:CANCELLED", "END:VEVENT", "END:VCALENDAR",
].join("\r\n");

test("CUSA breakfast entries follow dated exceptions and DST with distinct occurrence URLs", () => {
  const config = { name: "Carleton CUSA Breakfast Club", breakfastOnly: true,
    calendarPage: "https://www.cusaonline.ca/events/" };
  const events = parseIcalEvents(ics, config, Date.parse("2026-10-24T12:00:00Z"));
  assert.deepEqual(events.map((event) => event.startTime), [
    "2026-10-26T12:30:00.000Z", "2026-11-09T13:30:00.000Z", "2026-11-16T13:30:00.000Z",
  ]);
  assert.equal(new Set(events.map((event) => event.sourceUrl)).size, 3);
  assert.ok(events.every((event) => classifyFoodEvent(event).isFree));
  assert.equal(isCrossSourceDuplicate(events[0], { ...events[0],
    sourceName: "Carleton Current Students", title: "Free Breakfast Club" }), true);
  assert.equal(isCrossSourceDuplicate(events[0], { ...events[1],
    sourceName: "Carleton Current Students" }), false);
});

test("Sprott is enabled and CSES can use a supplied public calendar", async () => {
  assert.ok(carletonSources.some((source) => source.name === "Carleton Sprott School of Business"));
  assert.ok(!carletonSources.some((source) => source.name === "Carleton Student Engineering Society"));
  const feed = "https://example.test/calendar.ics";
  const source = createCsesSource(feed, {
    now: () => Date.parse("2026-10-24T12:00:00Z"),
    sleep: async () => {},
    fetch: async (url) => {
      assert.equal(String(url), feed);
      return new Response(ics);
    },
  });
  const events = await source.collect();
  assert.equal(events.length, 4);
  assert.ok(events.every((event) => event.sourceName === "Carleton Student Engineering Society" &&
    event.sourceUrl.startsWith("https://www.mycses.ca/calendar#event-")));
});
