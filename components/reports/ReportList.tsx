"use client";

import { isActiveReport } from "@/lib/reports/active";
import { useLiveClock } from "@/lib/use-live-clock";
import type { FoodReport } from "@/types/report";
import ReportCard from "./ReportCard";

export default function ReportList({ reports, initialNow }: { reports: FoodReport[]; initialNow: number }) {
  const now = useLiveClock(initialNow);
  const active = reports.filter((report) => isActiveReport(report, now));
  if (!active.length) {
    return (
      <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/30 px-6 py-10 text-center">
        <p className="font-medium text-zinc-300">No active sightings right now</p>
        <p className="mt-2 text-sm text-zinc-500">Spot some free food? Be the first to report it.</p>
      </div>
    );
  }
  return <div className="space-y-4">{active.map((report) => (
    <ReportCard key={report.id} report={report} now={now} />
  ))}</div>;
}
