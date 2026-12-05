import assert from "node:assert/strict";
import { test } from "node:test";
import { createClient } from "@supabase/supabase-js";

test("the recent query excludes old history before pagination and history is newest first", async () => {
  const calls: URL[] = [];
  const client = createClient("https://example.test", "test-key", { global: {
    fetch: async (input) => {
      calls.push(new URL(String(input)));
      return Response.json(calls.length === 1 ? Array(100).fill({
        id: 1, title: "A", start_time: "2027-01-20T23:00:00Z",
      }) : []);
    },
  } });
  const { loadFoodEvents } = await import("../../lib/event-queries");
  const now = Date.parse("2027-01-20T23:00:00Z");
  await loadFoodEvents(client, now);
  await loadFoodEvents(client, now, 1);
  assert.match(calls[0].searchParams.get("or")!, /start_time.gte.*end_time.gte/);
  assert.equal(calls[1].searchParams.get("offset"), "100");
  assert.match(calls[2].searchParams.get("start_time")!, /^lt\./);
  assert.equal(calls[2].searchParams.get("order"), "start_time.desc,id.desc");
  assert.equal(calls[2].searchParams.get("offset"), "50");
});
