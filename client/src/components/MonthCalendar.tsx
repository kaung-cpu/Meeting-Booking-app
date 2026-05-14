import { useMemo } from "react";
import moment from "moment";
import _ from "lodash";
import {
  getMonthGrid,
  type DayAvailability,
  type MeetingInterval,
} from "../utils/calendarAvailability";
import { useSettings } from "../context/SettingsContext";
import { useQuery } from "@apollo/client/react";
import { GET_SLOTS } from "../graphql/slots";

type Slot = {
  id: string;
  startTime: string;
  endTime: string;
  date: string;
  isBooked: boolean;
  meetingId?: string;
};

type Props = {
  meetings: MeetingInterval[];
  /** First day of the visible month (any moment in that month is fine). */
  month: moment.Moment;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  selectedDayKey: string | null;
  onSelectDay: (dayKey: string | null) => void;
};

const weekdayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function MonthCalendar({
  meetings,
  month,
  onPrevMonth,
  onNextMonth,
  selectedDayKey,
  onSelectDay,
}: Props) {
  const settings = useSettings();
  
  const startDate = month.clone().startOf('month').format('YYYY-MM-DD');
  const endDate = month.clone().endOf('month').format('YYYY-MM-DD');
  
  const { data: slotsData } = useQuery<{ slots: Slot[] }>(GET_SLOTS, {
    variables: { startDate, endDate },
    skip: !startDate || !endDate,
  });

  const slots = slotsData?.slots || [];

  const cells = useMemo(
    () => (settings ? getMonthGrid(month, meetings, settings) : []),
    [month, meetings, settings],
  );

  const getAvailableSlotsForDay = (dayKey: string) => {
    return slots.filter(slot => slot.date === dayKey && !slot.isBooked);
  };

  const getTotalSlotsForDay = (dayKey: string) => {
    return slots.filter(slot => slot.date === dayKey).length;
  };

  const summary = useMemo(() => {
    const inMonth = cells.filter((c) => c.inMonth);
    return _.countBy(inMonth, (c) => c.availability) as Partial<
      Record<DayAvailability, number>
    >;
  }, [cells]);

  const title = month.clone().startOf("month").format("MMMM YYYY");

  return (
    <div className="cal">
      <div className="calHead">
        <h2>Availability</h2>
        <p className="muted calSub">
          Days use your local timezone. “Full” means the work window is covered with
          no gaps (after merging overlaps).
        </p>
      </div>

      <div className="calNav">
        <button type="button" className="btn" onClick={onPrevMonth}>
          ← Prev
        </button>
        <span className="calTitle">{title}</span>
        <button type="button" className="btn" onClick={onNextMonth}>
          Next →
        </button>
      </div>

      <div className="calLegend">
        <span className="calLegendItem">
          <span className="calLegendSwatch calDay--free" /> Free
        </span>
        <span className="calLegendItem">
          <span className="calLegendSwatch calDay--partial" /> Partial
        </span>
        <span className="calLegendItem">
          <span className="calLegendSwatch calDay--full" /> Fully booked
        </span>
        <span className="calLegendMuted muted">
          This month: {summary.free ?? 0} free · {summary.partial ?? 0} partial ·{" "}
          {summary.full ?? 0} full
        </span>
      </div>

      <div className="calWeekdays">
        {weekdayLabels.map((d) => (
          <div key={d} className="calWeekday">
            {d}
          </div>
        ))}
      </div>

      <div className="calGrid">
        {cells.map((c) => {
          const key = c.day.format("YYYY-MM-DD");
          const selected = selectedDayKey === key;
          const availableSlots = getAvailableSlotsForDay(key);
          const totalSlots = getTotalSlotsForDay(key);
          
          return (
            <button
              key={key}
              type="button"
              className={[
                "calDay",
                `calDay--${c.availability}`,
                !c.inMonth ? "calDay--outside" : "",
                selected ? "calDay--selected" : "",
                totalSlots > 0 ? "calDay--has-slots" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onSelectDay(selected ? null : key)}
              title={`${key} — ${c.availability}${totalSlots > 0 ? ` (${availableSlots.length}/${totalSlots} slots available)` : ''}`}
            >
              <span className="calDayNum">{c.day.date()}</span>
              {totalSlots > 0 && (
                <div className="calDaySlots">
                  {availableSlots.length > 0 ? (
                    <span className="calDaySlotCount available">{availableSlots.length}</span>
                  ) : (
                    <span className="calDaySlotCount booked">{totalSlots}</span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedDayKey && (
        <p className="muted calHint">
          Showing meetings on <strong>{selectedDayKey}</strong>. Click the day again
          to clear.
        </p>
      )}
    </div>
  );
}
