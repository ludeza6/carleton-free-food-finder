import { createCalendarSource } from "./wordpress-calendar";

export const sprottSource = createCalendarSource({
  sourceName: "Carleton Sprott School of Business",
  calendarUrl: "https://sprott.carleton.ca/wp-json/cutheme/v1/cu-calendar",
  detailUrl: "https://sprott.carleton.ca/wp-json/wp/v2/cu_event/",
});
