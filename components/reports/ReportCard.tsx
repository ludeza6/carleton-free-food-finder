"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { MapPin, ThumbsDown, ThumbsUp } from "pixelarticons/react";
import { calculateSurvivalScore } from "@/lib/reports/survival-score";
import type { FoodReport } from "@/types/report";
import { cleanFeedText, getFoodSprite, SpriteSlot } from "@/components/radar/PixelFoodSprites";

const subscribe = (listener: () => void) => {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
};
const fresh = () => false;

export default function ReportCard({ report, now, index = 0, onGone }: {
  report: FoodReport; now: number; index?: number; onGone?: (report: FoodReport) => void;
}) {
  const router = useRouter();
  const voteKey = `cf3-report-vote-${report.id}`;
  const savedVote = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(voteKey) === "true"; } catch { return false; }
  }, fresh);
  const [updated, setUpdated] = useState<FoodReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [burst, setBurst] = useState<"still_here" | "gone" | null>(null);
  const current = updated && updated.still_here_count + updated.gone_count >
    report.still_here_count + report.gone_count ? updated : report;
  const gone = current.status === "gone";
  const score = gone ? 0 : calculateSurvivalScore(current, now).score;
  const age = Math.max(0, Math.floor((now - Date.parse(current.created_at)) / 60_000));
  const relative = age < 1 ? "Just now" : age < 60 ? `${age}m ago` : `${Math.floor(age / 60)}h ago`;

  async function vote(choice: "still_here" | "gone") {
    if (submitting || updated || savedVote || gone) return;
    setSubmitting(true);
    setError(false);
    try {
      const response = await fetch(`/api/reports/${report.id}/confirm`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ vote: choice }),
      });
      if (!response.ok) {
        if (response.status === 409 || response.status === 404) router.refresh();
        throw new Error("Vote failed");
      }
      const next = await response.json() as FoodReport;
      setUpdated(next);
      setBurst(choice);
      try { localStorage.setItem(voteKey, "true"); } catch { /* In-memory vote still applies. */ }
      if (next.status === "gone") onGone?.(next);
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setSubmitting(false);
    }
  }

  return <motion.article className={`radar-row event-card sighting-row${gone ? " is-gone" : ""}`}
    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
    transition={{ type: "spring", stiffness: 420, damping: 32, delay: Math.min(index, 10) * 0.03 }}>
    <SpriteSlot kind={getFoodSprite(current.food_type, current.notes)} />
    <div className="radar-row-info">
      <div className="radar-tags"><span className={gone ? "" : "tag-live"}>[ {gone ? "Gone" : `Live / ${relative}`} ]</span></div>
      <h3>{cleanFeedText(current.food_type) || "Food sighting"}</h3>
      <p className="radar-row-meta"><MapPin width={15} height={15} aria-hidden="true" />{cleanFeedText(current.building)}{current.room && ` / ${cleanFeedText(current.room)}`}</p>
      {current.notes && <p className="radar-row-description" title={cleanFeedText(current.notes)}>{cleanFeedText(current.notes)}</p>}
    </div>
    <div className="radar-row-actions">
      {!gone && <div className="radar-votes">
        {(["still_here", "gone"] as const).map((choice) => {
          const positive = choice === "still_here";
          const count = positive ? current.still_here_count : current.gone_count;
          return <motion.button className="radar-control radar-vote" type="button" key={choice} whileTap={{ scale: 0.94 }}
            disabled={submitting || !!updated || savedVote} onClick={() => vote(choice)}>
            {positive ? <ThumbsUp width={15} height={15} aria-hidden="true" /> : <ThumbsDown width={15} height={15} aria-hidden="true" />}{positive ? "Still there" : "All gone"}
            <span className="vote-count"><AnimatePresence initial={false} mode="popLayout">
              <motion.span key={count} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }}>{count}</motion.span>
            </AnimatePresence></span>
            {burst === choice && <span className="pixel-burst" aria-hidden="true"><i /><i /><i /><i /></span>}
          </motion.button>;
        })}
      </div>}
      <div className="radar-level"><span>Food remaining</span><span>{score}%</span></div>
      <div className="radar-meter" role="meter" aria-label="Estimated food remaining" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}><span style={{ width: `${score}%` }} /></div>
      {error && <p className="radar-error" role="alert">Vote failed. Try again.</p>}
    </div>
  </motion.article>;
}
