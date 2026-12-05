# Campus calendar sources

- **CCSS:** The public events index at https://ccss.carleton.ca/events/ links
  to dated event pages. The collector uses the detail page for the description,
  time and venue. Times are interpreted as Ottawa wall-clock times. Listings
  without a usable time are skipped.
- **CUSA Breakfast Club:** The calendar linked from
  https://www.cusaonline.ca/advocacy-campaigns/breakfast/ exposes a public
  iCalendar feed. CF3 uses published occurrences (including recurrence
  exceptions) up to 45 days out. It does not extrapolate from the promotional
  page. Each occurrence has a distinct source key linking to the CUSA calendar.
- **Sprott:** The public WordPress calendar at
  https://sprott.carleton.ca/wp-json/cutheme/v1/cu-calendar and its event details
  use the same format as the other Carleton WordPress collectors.
- **CSES:** https://www.mycses.ca/calendar uses an embedded calendar widget.
  No public machine-readable feed has been verified. Set `CSES_ICAL_URL` in
  the local environment or GitHub Actions repository variables once an
  organizer-published HTTPS iCalendar export is available. It is disabled by
  default. Only use a feed intended for public distribution.

All four use CF3's existing free-food classifier and cross-source duplicate
matching. Generic mentions of an event or a venue do not establish free food.
`npm run collector:test` collects and classifies without storing events or
sending notifications.
