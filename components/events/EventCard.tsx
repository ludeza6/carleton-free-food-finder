import { useState } from "react";
import { ArrowRight, Clock, MapPin } from "pixelarticons/react";
import { eventStatus } from "@/lib/event-time";
import type { FoodEvent } from "@/types/event";
import { cleanFeedText, getFoodSprite, SpriteSlot } from "@/components/radar/PixelFoodSprites";

const ottawaTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", weekday: "short", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit",
});

const ottawaDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", weekday: "short", month: "short", day: "numeric",
});

export default function EventCard({ occurrences, now }: { occurrences: FoodEvent[]; now: number }) {
  const [selected, setSelected] = useState<number | null>(null);
  const event = occurrences.find((item) => item.id === selected) ?? occurrences[0];
  const dates = occurrences.map((item) => ottawaDate.format(new Date(item.start_time)));
  const status = eventStatus(event.start_time, event.end_time, now);
  const label = status === "UPCOMING" ? "Upcoming" : status === "HAPPENING_NOW" ? "Happening now" : "Ended";
  const description = event.description && cleanFeedText(event.description);
  return <article className={`radar-row event-card scheduled-row${status === "ENDED" ? " is-ended" : ""}`}>
    <SpriteSlot kind={getFoodSprite(event.title, event.description, event.food_type)} />
    <div className="radar-row-info">
      <div className="radar-tags"><span className={status === "ENDED" ? "" : "tag-scheduled"}>[ {label} ]</span>
        {event.food_type && <span>[ {cleanFeedText(event.food_type)} ]</span>}
        {occurrences.length > 1 && <span>[ Recurring &middot; {occurrences.length}x ]</span>}
        {event.registration_required && <span>[ RSVP req ]</span>}
      </div>
      <h3>{cleanFeedText(event.title) || "Campus event"}</h3>
      <p className="radar-row-meta"><MapPin width={15} height={15} aria-hidden="true" />{cleanFeedText(event.building)}{event.room && ` / ${cleanFeedText(event.room)}`}</p>
      {occurrences.length > 1 && <div className="radar-dates" role="group" aria-label="Event dates">
        {occurrences.map((item, index) => (
          <button key={item.id} type="button" aria-pressed={item.id === event.id}
            aria-label={ottawaTime.format(new Date(item.start_time))}
            onClick={() => setSelected(item.id)}>
            [ {dates.indexOf(dates[index]) === dates.lastIndexOf(dates[index])
              ? dates[index] : ottawaTime.format(new Date(item.start_time))} ]
          </button>
        ))}
      </div>}
      <p className="radar-row-meta" aria-live="polite"><Clock width={15} height={15} aria-hidden="true" /><span>{ottawaTime.format(new Date(event.start_time))}
        {event.end_time && ` to ${ottawaTime.format(new Date(event.end_time))}`}</span></p>
      {description && <p className="radar-row-description" title={description}>{description}</p>}
    </div>
    <div className="radar-row-actions radar-event-link">
      {event.source_url && <a className="radar-control" href={event.source_url} target="_blank" rel="noreferrer">
        {event.registration_required ? "RSVP details" : "Event details"} <ArrowRight width={16} height={16} aria-hidden="true" />
      </a>}
      {event.source_name && <p>Source: {cleanFeedText(event.source_name)}</p>}
    </div>
  </article>;
}
