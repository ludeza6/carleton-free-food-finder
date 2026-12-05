import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { FoodEvent } from "../types/event";
import { RECENT_EVENT_WINDOW_MS } from "./event-time";
import { prepareFoodEvents } from "./food-events";

export const HISTORY_PAGE_SIZE = 50;

export async function loadFoodEvents(client: SupabaseClient, now: number, historyPage?: number) {
  const nowIso = new Date(now).toISOString();
  const recentStart = new Date(now - RECENT_EVENT_WINDOW_MS).toISOString();
  const query = () => client.from("food_events")
    .select("id,title,description,start_time,end_time,building,room,latitude,longitude,food_type,is_free,registration_required,source_name,source_url,confidence")
    .eq("is_free", true);

  if (historyPage !== undefined) {
    const offset = historyPage * HISTORY_PAGE_SIZE;
    const { data, error } = await query().lt("start_time", recentStart)
      .or(`end_time.is.null,end_time.lt.${nowIso}`)
      .order("start_time", { ascending: false }).order("id", { ascending: false })
      .range(offset, offset + HISTORY_PAGE_SIZE);
    if (error) throw error;
    return {
      events: prepareFoodEvents((data ?? []).slice(0, HISTORY_PAGE_SIZE) as FoodEvent[]),
      hasMore: (data?.length ?? 0) > HISTORY_PAGE_SIZE,
    };
  }

  const rows: FoodEvent[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query()
      .or(`start_time.gte.${recentStart},end_time.gte.${nowIso}`)
      .order("start_time").order("id").range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as FoodEvent[]));
    if ((data?.length ?? 0) < pageSize) break;
  }
  return { events: prepareFoodEvents(rows), hasMore: false };
}
