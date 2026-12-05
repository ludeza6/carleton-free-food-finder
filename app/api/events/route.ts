import { createClient } from "@/lib/supabase/server";
import { loadFoodEvents } from "@/lib/event-queries";
import { eventEndTime } from "@/lib/event-time";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const page = request.nextUrl.searchParams.get("history");
  if (page !== null && (!/^\d{1,5}$/.test(page))) {
    return NextResponse.json({ error: "Invalid history page" }, { status: 400 });
  }

  const supabase = await createClient();
  const now = Date.now();
  try {
    const result = await loadFoodEvents(supabase, now, page === null ? undefined : Number(page));
    if (page !== null) return NextResponse.json(result);
    return NextResponse.json(result.events.filter((event) =>
      eventEndTime(event.start_time, event.end_time) >= now,
    ));
  } catch (error) {
    console.error("Failed to load food events:", error);
    return NextResponse.json({ error: "Failed to load food events" }, { status: 500 });
  }
}
