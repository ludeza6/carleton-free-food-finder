import assert from "node:assert/strict";
import { test } from "node:test";
import { eventStatus } from "../../lib/event-time";
import { isActiveReport } from "../../lib/reports/active";
import { requiresRegistration } from "../registration";
import { deduplicateEvents } from "../deduplication";
import { parseCalendarEvent } from "./sources/wordpress-calendar";
import fixture from "./fixtures/student-experience-calendar.json";

test("event status changes at the start and bounded end, including unknown durations", () => {
  const start = "2027-01-20T18:00:00-05:00";
  const end = "2027-01-20T23:30:00Z";
  assert.equal(eventStatus(start, null, Date.parse(start) - 1), "UPCOMING");
  assert.equal(eventStatus(start, null, Date.parse(start)), "HAPPENING_NOW");
  assert.equal(eventStatus(start, null, Date.parse("2027-01-21T01:00:00.001Z")), "ENDED");
  assert.equal(eventStatus(start, end, Date.parse(end) + 1), "ENDED");
});

test("expired and removed sightings are excluded", () => {
  const expires_at = "2027-01-20T23:00:00Z";
  const now = Date.parse(expires_at);
  assert.equal(isActiveReport({ status: "active", expires_at }, now - 1), true);
  assert.equal(isActiveReport({ status: "active", expires_at }, now), false);
  assert.equal(isActiveReport({ status: "gone", expires_at }, now - 1), false);
});

test("registration survives deduplication and optional reminders do not count", () => {
  const event = parseCalendarEvent(fixture.posts[0], "Carleton Student Experience Office").event;
  const prior = {
    ...event, registrationRequired: undefined, sourceName: "Carleton Current Students",
    sourceUrl: "https://students.carleton.ca/events/panda",
  };
  assert.equal(event.registrationRequired, true);
  assert.equal(deduplicateEvents([prior, event])[0].registrationRequired, true);
  assert.equal(requiresRegistration("<p>Registration in advance is required.</p>"), true);
  assert.equal(requiresRegistration("Registration is not required. Sign up for a reminder."), false);
});
