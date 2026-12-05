import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { loadFoodEvents } from "@/lib/event-queries";
import FoodNotificationWatcher from "@/components/notifications/FoodNotificationWatcher";
import RadarDashboard from "@/components/radar/RadarDashboard";
import type { FoodReport } from "@/types/report";

async function RadarData() {
  const supabase = await createClient();
  const now = new Date();
  const [official, sightings] = await Promise.allSettled([
    loadFoodEvents(supabase, now.getTime()),
    supabase.from("food_reports").select("*")
      .in("status", ["active", "gone"]).gt("expires_at", now.toISOString())
      .order("created_at", { ascending: false }),
  ]);
  if (official.status === "rejected") console.error("Failed to load events:", official.reason);
  if (sightings.status === "rejected" || sightings.value.error) console.error("Failed to load sightings");
  return <RadarDashboard
    initialNow={now.getTime()}
    events={official.status === "fulfilled" ? official.value.events : null}
    reports={sightings.status === "fulfilled" && !sightings.value.error
      ? (sightings.value.data ?? []) as FoodReport[] : null}
  />;
}

export default function Home() {
  return (
    <main className="radar">
      <FoodNotificationWatcher />
      <Suspense fallback={<div className="radar-wrap radar-loading" role="status">CF3 / Loading feed...</div>}>
        <RadarData />
      </Suspense>
    </main>
  );
}
