function minutesFromMidnightInTimeZone(isoString, timeZone) {
  const d = new Date(isoString);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const hourPart = parts.find((p) => p.type === "hour");
  const minutePart = parts.find((p) => p.type === "minute");
  if (!hourPart || !minutePart) {
    throw new Error("Invalid timeZone or date for work-hour validation");
  }
  const hour = Number.parseInt(hourPart.value, 10);
  const minute = Number.parseInt(minutePart.value, 10);
  if (Number.isNaN(hour) || Number.isNaN(minute)) {
    throw new Error("Invalid timeZone or date for work-hour validation");
  }
  return hour * 60 + minute;
}

/**
 * Uses IANA timezone from the client (e.g. Asia/Bangkok) so 17:00 matches the user’s wall clock.
 */
function assertWorkDayWallClocks(startIso, endIso, timeZone, settings) {
  let startMin;
  let endMin;
  try {
    startMin = minutesFromMidnightInTimeZone(startIso, timeZone);
    endMin = minutesFromMidnightInTimeZone(endIso, timeZone);
  } catch {
    throw new Error("Invalid timeZone; use an IANA name like Asia/Bangkok");
  }

  const minStart = settings.workStartHour * 60;
  const maxEnd = settings.workEndHour * 60;

  if (startMin < minStart) {
    throw new Error(`Start time must be at or after ${settings.workStartHour}:00.`);
  }
  if (startMin >= maxEnd) {
    throw new Error("Start time must be before the work day ends.");
  }
  if (endMin > maxEnd) {
    throw new Error("Pick a time before the work day ends.");
  }
}

module.exports = { assertWorkDayWallClocks };
