import { ArrowRight, Clock, MapPin } from "pixelarticons/react";
import { eventStatus } from "@/lib/event-time";
import type { FoodEvent } from "@/types/event";
import { cleanFeedText, getFoodSprite, SpriteSlot } from "@/components/radar/PixelFoodSprites";

const ottawaTime = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Toronto", weekday: "short", month: "short", day: "numeric",
  hour: "numeric", minute: "2-digit",
});

export default function EventCard({ event, now }: { event: FoodEvent; now: number }) {
  const status = eventStatus(event.start_time, event.end_time, now);
  const label = status === "UPCOMING" ? "Upcoming" : status === "HAPPENING_NOW" ? "Happening now" : "Ended";
  const description = event.description && cleanFeedText(event.description);
  return <article className={`radar-row event-card scheduled-row${status === "ENDED" ? " is-ended" : ""}`}>
    <SpriteSlot kind={getFoodSprite(event.title, event.description, event.food_type)} />
    <div className="radar-row-info">
      <div className="radar-tags"><span className={status === "ENDED" ? "" : "tag-scheduled"}>[ {label} ]</span>
        {event.food_type && <span>[ {cleanFeedText(event.food_type)} ]</span>}
        {event.registration_required && <span>[ RSVP req ]</span>}
      </div>
      <h3>{cleanFeedText(event.title) || "Campus event"}</h3>
      <p className="radar-row-meta"><MapPin width={15} height={15} aria-hidden="true" />{cleanFeedText(event.building)}{event.room && ` / ${cleanFeedText(event.room)}`}</p>
      <p className="radar-row-meta"><Clock width={15} height={15} aria-hidden="true" /><span>{ottawaTime.format(new Date(event.start_time))}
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
