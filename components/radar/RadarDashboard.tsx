"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Close, ListBox, MapPin, Plus, Radio, Chart } from "pixelarticons/react";
import EventList from "@/components/events/EventList";
import ReportCard from "@/components/reports/ReportCard";
import ReportForm from "@/components/reports/ReportForm";
import NotificationButton from "@/components/notifications/NotificationButton";
import { isActiveReport } from "@/lib/reports/active";
import { normalizeLocation } from "@/lib/event-series";
import { eventEndTime } from "@/lib/event-time";
import { useLiveClock } from "@/lib/use-live-clock";
import type { FoodEvent } from "@/types/event";
import type { FoodReport } from "@/types/report";
import { cleanFeedText } from "./PixelFoodSprites";

export default function RadarDashboard({ events, reports, initialNow }: {
  events: FoodEvent[] | null; reports: FoodReport[] | null; initialNow: number;
}) {
  const now = useLiveClock(initialNow);
  const [drawer, setDrawer] = useState(false);
  const [selectedBuilding, setBuilding] = useState("");
  const [gone, setGone] = useState<FoodReport[]>([]);
  const drawerRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<HTMLButtonElement>(null);
  const mobileActionRef = useRef<HTMLButtonElement>(null);
  const active = (reports ?? []).filter((report) => isActiveReport(report, now) && !gone.some((item) => item.id === report.id));
  const buildings = new Map<string, string>();
  const hotspots = new Map<string, number>();
  const totals = new Map<string, number>();
  for (const record of [...active, ...(events ?? [])]) {
    const key = normalizeLocation(record.building);
    if (key && key !== "location tbd") buildings.set(key, cleanFeedText(record.building));
  }
  for (const report of active) {
    const key = normalizeLocation(report.building);
    if (buildings.get(key)) hotspots.set(key, (hotspots.get(key) ?? 0) + 1);
  }
  for (const record of [...active, ...(events ?? []).filter((event) =>
    event.is_free && eventEndTime(event.start_time, event.end_time) >= now)]) {
    const key = normalizeLocation(record.building);
    if (buildings.get(key)) totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  const leaderboard = [...totals].sort(([a, countA], [b, countB]) =>
    countB - countA || a.localeCompare(b)).slice(0, 4);
  const choices = [...buildings].filter(([, label]) => label).sort((a, b) => a[1].localeCompare(b[1]));
  const building = buildings.get(selectedBuilding) ? selectedBuilding : "";
  const ranked = [...hotspots].sort((a, b) => b[1] - a[1]).slice(0, 4);
  const matches = (record: FoodReport) => !building || normalizeLocation(record.building) === building;
  const visible = active.filter(matches);
  const recentlyGone = [...new Map([...(reports ?? []).filter((report) => report.status === "gone"), ...gone]
    .map((report) => [report.id, report])).values()].filter((item) => Date.parse(item.expires_at) > now && matches(item));

  function openDrawer() {
    setDrawer(true);
    requestAnimationFrame(() => {
      drawerRef.current?.scrollIntoView({ block: "nearest" });
      drawerRef.current?.focus({ preventScroll: true });
    });
  }

  function closeDrawer() {
    setDrawer(false);
    const trigger = actionRef.current?.getClientRects().length ? actionRef.current : mobileActionRef.current;
    trigger?.focus();
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="radar-wrap">
        <header className="radar-header">
          <div className="radar-brand">
            <span className="radar-mark" aria-hidden="true"><Radio width={24} height={24} aria-hidden="true" /></span>
            <div><h1>CF3<span>.</span></h1><p>Campus Food Radar</p></div>
          </div>
          <div className="radar-header-right">
            <span className="radar-status"><span aria-hidden="true" className={active.length ? "ping is-live" : "ping"} />{reports === null ? "Feed offline" : `${active.length} active ${active.length === 1 ? "sighting" : "sightings"}`}</span>
            <div className="radar-desktop-alert"><NotificationButton /></div>
            <button ref={actionRef} type="button" className="radar-action radar-desktop-cta" aria-expanded={drawer} aria-controls="sighting-drawer" onClick={drawer ? closeDrawer : openDrawer}>
              {drawer ? <Close width={18} height={18} aria-hidden="true" /> : <Plus width={18} height={18} aria-hidden="true" />} {drawer ? "Close drawer" : "Drop a sighting"}
            </button>
          </div>
        </header>

        <div id="sighting-drawer" ref={drawerRef} tabIndex={-1} className="radar-drawer-anchor" onKeyDown={(event) => {
          if (drawer && event.key === "Escape") closeDrawer();
        }}>
          <AnimatePresence initial={false}>
            {drawer && <motion.section className="radar-drawer" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }}>
              <ReportForm onClose={closeDrawer} onSubmitted={() => setBuilding("")} />
            </motion.section>}
          </AnimatePresence>
        </div>

        <div className="radar-layout">
          <div id="food-feed" className="radar-main">
            <div className="radar-mobile-building">
              <label htmlFor="mobile-building">Building</label>
              <select id="mobile-building" value={building} onChange={(event) => setBuilding(event.target.value)}>
                <option value="">All buildings</option>
                {choices.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </div>
            <section aria-labelledby="sightings-heading" className="radar-feed-section">
              <div className="radar-section-head"><h2 id="sightings-heading"><Radio width={20} height={20} aria-hidden="true" /> Live sightings</h2><span>{String(visible.length).padStart(2, "0")} live</span></div>
              {reports === null ? <p className="radar-empty" role="status">Sightings are temporarily unavailable.</p>
                : !visible.length && <p className="radar-empty">{building ? "No live sightings in this building." : "No live sightings right now."}</p>}
              <div className="radar-feed" key={building}>
                {visible.map((report, index) => <ReportCard key={report.id} report={report} now={now} index={index}
                  onGone={(updated) => setGone((previous) => [...previous, updated])} />)}
              </div>
            </section>
            <section aria-labelledby="scheduled-heading" className="radar-feed-section scheduled">
              <div className="radar-section-head"><h2 id="scheduled-heading"><ListBox width={20} height={20} aria-hidden="true" /> Scheduled food</h2><span>Event feed</span></div>
              {events === null ? <p className="radar-empty" role="status">The event feed is temporarily unavailable.</p>
                : <EventList events={events} now={now} building={building} />}
            </section>
            {recentlyGone.length > 0 && <section aria-labelledby="gone-heading" className="radar-feed-section">
              <div className="radar-section-head"><h2 id="gone-heading">Recently gone</h2></div>
              <div className="radar-feed">{recentlyGone.map((report) => <ReportCard key={report.id} report={report} now={now} />)}</div>
            </section>}
          </div>
          <aside className="radar-rail" aria-label="Campus activity">
            <section><h2><MapPin width={18} height={18} aria-hidden="true" /> Buildings</h2>
              <div className="radar-chips" aria-label="Filter by building">
                {[["", "All"], ...choices].map(([key, label]) => <button key={key} type="button" aria-pressed={key === building} onClick={() => setBuilding(key)}>
                  {key === building && <motion.span className="radar-filter-glow" layoutId="activeBuilding" />}<span>{label}</span>
                </button>)}
              </div>
            </section>
            {ranked.length > 0 && <section><h2><Radio width={18} height={18} aria-hidden="true" /> Campus hotspots</h2>
              <ol className="radar-hotspots">{ranked.map(([key, count]) =>
                <li key={key}><button type="button" onClick={() => setBuilding(key)}><span>{buildings.get(key)}</span><b>{String(count).padStart(2, "0")}</b></button></li>
              )}</ol>
            </section>}
            {leaderboard.length > 0 && <section>
              <h2><Chart width={18} height={18} aria-hidden="true" /> Building leaderboard</h2>
              <ol className="radar-leaderboard">
                {leaderboard.map(([key, count]) => <li key={key}>
                  <button type="button" aria-pressed={building === key} onClick={() => setBuilding(key)}>
                    <span>{buildings.get(key)}</span><b>{String(count).padStart(2, "0")}</b>
                    <span className="radar-leader-track" aria-hidden="true">
                      <span style={{ width: `${count / leaderboard[0][1] * 100}%` }} />
                    </span>
                  </button>
                </li>)}
              </ol>
            </section>}
          </aside>
        </div>

        <footer className="radar-footer"><span>CF3 / Campus Food Radar</span><span>Independent tool for Carleton University students</span></footer>
        <nav className="radar-mobile-nav" aria-label="Feed actions">
          <a href="#food-feed"><ListBox width={20} height={20} aria-hidden="true" /> Feed</a>
          <button ref={mobileActionRef} type="button" aria-expanded={drawer} aria-controls="sighting-drawer" onClick={drawer ? closeDrawer : openDrawer}><Plus width={20} height={20} aria-hidden="true" /> Spot food</button>
          <NotificationButton compact />
        </nav>
      </div>
    </MotionConfig>
  );
}
