import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanFeedText, getFoodSprite } from "../../components/radar/PixelFoodSprites";
import { groupUpcomingEvents } from "../../lib/event-series";
import type { FoodEvent } from "../../types/event";

const base: FoodEvent = {
  id: 1, title: "Free Breakfast Club", description: "Coffee and snacks",
  start_time: "2026-12-07T13:30:00Z", end_time: null, building: "The Wing", room: null,
  latitude: null, longitude: null, food_type: "Breakfast", is_free: true,
  registration_required: false, source_name: "CUSA", source_url: "https://example.test/1", confidence: 1,
};

test("recurring cards group normalized titles and locations, with soonest dates first", () => {
  const later = { ...base, id: 2, title: "Free  BREAKFAST Club \u{1f34e}", building: " the wing ", start_time: "2026-12-10T14:00:00Z", source_url: "https://example.test/2" };
  const otherRoom = { ...base, id: 3, room: "123" };
  const past = { ...base, id: 4, start_time: "2026-12-01T14:00:00Z" };
  const groups = groupUpcomingEvents([later, otherRoom, base, past], Date.parse("2026-12-05"), cleanFeedText);
  assert.deepEqual(groups.map((group) => group.occurrences.map((item) => item.id)), [[4], [1, 2], [3]]);
  assert.equal(groups[1].occurrences[1].source_url, later.source_url);
});

test("breakfast uses pancakes even with incidental snacks; coffee and sweets retain their own sprites", () => {
  assert.equal(getFoodSprite("Free Breakfast Club", "Snacks and coffee"), "breakfast");
  assert.equal(getFoodSprite("Pancake buffet"), "breakfast");
  assert.equal(getFoodSprite("Coffee and snacks"), "coffee");
  assert.equal(getFoodSprite("Cookie bake sale"), "snack");
});
