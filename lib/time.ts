// The free Gemini quota resets at midnight Pacific time, so daily limits use the Pacific date.
export function pacificDay(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(d);
}
export function mountainTime(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", hour: "numeric", minute: "2-digit" }).format(new Date(iso)).toLowerCase();
}
export function longDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", weekday: "long", month: "long", day: "numeric" }).format(d);
}
export function shortDate(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/Denver", month: "short", day: "numeric", year: new Date(iso).getFullYear() === new Date().getFullYear() ? undefined : "numeric" }).format(new Date(iso));
}
export function monthDay(iso: string) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: new Date(iso).getUTCFullYear() === new Date().getUTCFullYear() ? undefined : "numeric" }).format(new Date(iso));
}
export const QUOTA_MESSAGE = "Searches are back at midnight Pacific time.";
