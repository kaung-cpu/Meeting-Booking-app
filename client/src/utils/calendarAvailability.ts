import moment from "moment";
import _ from "lodash";
import type { Settings } from "../context/SettingsContext";

export type DayAvailability = "free" | "partial" | "full";

export type MeetingInterval = { startAt: string; endAt: string };

function workWindowForDay(day: moment.Moment, settings: Settings) {
  const start = day
    .clone()
    .startOf("day")
    .hour(settings.workStartHour)
    .minute(0)
    .second(0)
    .millisecond(0);
  const end = day
    .clone()
    .startOf("day")
    .hour(settings.workEndHour)
    .minute(0)
    .second(0)
    .millisecond(0);
  return { start, end };
}

function mergeIntervals(intervals: [number, number][]): [number, number][] {
  if (intervals.length === 0) return [];
  const sorted = _.sortBy(intervals, (pair) => pair[0]);
  const merged: [number, number][] = [];
  let [curS, curE] = sorted[0]!;
  for (let i = 1; i < sorted.length; i++) {
    const [s, e] = sorted[i]!;
    if (s <= curE) curE = Math.max(curE, e);
    else {
      merged.push([curS, curE]);
      curS = s;
      curE = e;
    }
  }
  merged.push([curS, curE]);
  return merged;
}

/** Classify a calendar day using meetings clipped to the local work window. */
export function getDayAvailability(
  day: moment.Moment,
  meetings: MeetingInterval[],
  settings: Settings,
): DayAvailability {
  if (!settings.workDays.includes(day.day())) return "free";
  const { start: wStart, end: wEnd } = workWindowForDay(day, settings);
  const w0 = wStart.valueOf();
  const w1 = wEnd.valueOf();

  const clipped: [number, number][] = [];
  for (const m of meetings) {
    const ms = moment(m.startAt).valueOf();
    const me = moment(m.endAt).valueOf();
    const a = Math.max(ms, w0);
    const b = Math.min(me, w1);
    if (b > a) clipped.push([a, b]);
  }

  if (clipped.length === 0) return "free";

  const merged = mergeIntervals(clipped);
  if (merged.length === 1) {
    const [a, b] = merged[0]!;
    const tol = 60_000;
    if (a <= w0 + tol && b >= w1 - tol) return "full";
  }
  return "partial";
}

export type MonthCell = {
  day: moment.Moment;
  inMonth: boolean;
  availability: DayAvailability;
};

/** 6×7 grid starting on the Sunday of the week that contains the 1st of `month`. */
export function getMonthGrid(
  month: moment.Moment,
  meetings: MeetingInterval[],
  settings: Settings,
): MonthCell[] {
  const anchor = month.clone().startOf("month");
  const gridStart = anchor.clone().startOf("month").startOf("week");
  const cells: MonthCell[] = [];
  for (let i = 0; i < 42; i++) {
    const day = gridStart.clone().add(i, "days");
    cells.push({
      day,
      inMonth: day.month() === anchor.month(),
      availability: getDayAvailability(day, meetings, settings),
    });
  }
  return cells;
}

/** Meetings that overlap a local calendar day (for list filtering). */
export function meetingsOverlappingLocalDay<T extends MeetingInterval>(
  meetings: T[],
  dayKey: string,
): T[] {
  const d = moment(dayKey, "YYYY-MM-DD", true);
  if (!d.isValid()) return [];
  const start = d.clone().startOf("day");
  const end = d.clone().endOf("day");
  return meetings.filter((m) => {
    const ms = moment(m.startAt);
    const me = moment(m.endAt);
    return ms.isBefore(end) && me.isAfter(start);
  });
}
