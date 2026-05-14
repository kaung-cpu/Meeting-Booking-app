import moment from "moment";
import type { Settings } from "../context/SettingsContext";

function minutesOfDay(m: moment.Moment) {
  return m.hour() * 60 + m.minute();
}

/** Client: validate `datetime-local` strings in the user’s local timezone. */
export function validateStartWallTime(
  startLocal: string,
  settings: Settings | null,
): string | true {
  if (!startLocal) return true;
  if (!settings) return true;
  const s = moment(startLocal);
  if (!s.isValid()) return true;
  const sm = minutesOfDay(s);
  const minStart = settings.workStartHour * 60;
  const maxEnd = settings.workEndHour * 60;
  if (sm < minStart)
    return `Start time must be at or after ${settings.workStartHour}:00.`;
  if (sm >= maxEnd) return "Start time must be before the work day ends.";
  return true;
}

export function validateEndWallTime(
  endLocal: string,
  settings: Settings | null,
): string | true {
  if (!endLocal) return true;
  if (!settings) return true;
  const e = moment(endLocal);
  if (!e.isValid()) return true;
  const em = minutesOfDay(e);
  const maxEnd = settings.workEndHour * 60;
  if (em > maxEnd) return "Pick a time before the work day ends.";
  return true;
}
