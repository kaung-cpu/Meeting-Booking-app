import React from 'react';
import moment from 'moment';
import type { Moment } from 'moment';
import { DATETIME_FORMAT } from '../utils/constants';
import './CalendarPicker.css';

export { CalendarPicker, type DateProps };

type DateProps = {
  /** @description day of month (1-31) */
  day: number;
  /** @description month of year (1-12) */
  month: number;
  year: number;
  /** @description UTC timestamp representing 00:00 AM of this date */
  timestamp?: number;
  dateString: string;
  endDateString?: string;
};

type CalendarPickerProps = {
  mode?: 'DATE' | 'MONTH' | 'RANGE' | 'DOB';
  visible: boolean;
  /** @description Date Format: YYYY-MM-DD */
  selectedDate?: Moment;
  confirmText?: string;
  cancelText?: string;
  canNext?: boolean;
  onClose: () => void;
  onConfirm: (date: DateProps) => void;
};

function CalendarPicker({
  mode = 'DATE',
  visible,
  selectedDate = moment(),
  cancelText = 'Cancel',
  confirmText = 'Confirm',
  canNext = true,
  onClose,
  onConfirm,
}: CalendarPickerProps) {
  const [selected, setSelected] = React.useState<DateProps>(() => ({
    dateString: selectedDate.format(DATETIME_FORMAT.BE_DATE_FORMAT),
    timestamp: selectedDate.valueOf(),
    year: selectedDate.year(),
    month: selectedDate.month() + 1,
    day: selectedDate.date(),
  }));

  const [selectedDayRange, setSelectedDayRange] = React.useState<DateProps>(() => ({
    dateString: '',
    timestamp: selectedDate.valueOf(),
    year: selectedDate.year(),
    month: selectedDate.month() + 1,
    day: selectedDate.date(),
    endDateString: undefined,
  }));

  const [markedDates, setMarkedDates] = React.useState<Set<string>>(new Set());
  const [showYear, setShowYear] = React.useState(false);

  if (!visible) return null;

  const handleDayPress = (dayString: string) => {
    if (mode === 'RANGE') {
      if (
        selectedDayRange.dateString &&
        !selectedDayRange.endDateString &&
        moment(dayString).diff(selectedDayRange.dateString, 'day') > 0 &&
        moment(dayString).diff(selectedDayRange.dateString, 'months', true) <= 3
      ) {
        const newMarkedDates = new Set<string>();
        for (
          const d = moment(selectedDayRange.dateString);
          d.isSameOrBefore(dayString);
          d.add(1, 'days')
        ) {
          newMarkedDates.add(d.format(DATETIME_FORMAT.BE_DATE_FORMAT));
        }
        setMarkedDates(newMarkedDates);
        setSelectedDayRange({ ...selectedDayRange, endDateString: dayString });
      } else {
        setSelectedDayRange({ ...selectedDayRange, dateString: dayString, endDateString: undefined });
        setMarkedDates(new Set([dayString]));
      }
    } else {
      const day = moment(dayString);
      setSelected({
        dateString: dayString,
        timestamp: day.valueOf(),
        year: day.year(),
        month: day.month() + 1,
        day: day.date(),
      });
    }
  };

  const renderCalendar = () => {
    const baseDate = mode === 'RANGE' ? moment(selectedDayRange.dateString || moment()) : moment(selected.dateString);
    const startOfMonth = baseDate.clone().startOf('month');
    const endOfMonth = baseDate.clone().endOf('month');
    const startDate = startOfMonth.clone().startOf('week');
    const endDate = endOfMonth.clone().endOf('week');

    const days = [];
    const current = startDate.clone();
    
    while (current.isSameOrBefore(endDate)) {
      days.push(current.clone());
      current.add(1, 'day');
    }

    const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    return (
      <div className="calendar-picker">
        <div className="calendar-header">
          <button 
            onClick={() => {
              const newDate = baseDate.clone().subtract(1, 'month');
              if (mode === 'RANGE') {
                setSelectedDayRange({ ...selectedDayRange, dateString: newDate.format(DATETIME_FORMAT.BE_DATE_FORMAT) });
              } else {
                setSelected({
                  dateString: newDate.format(DATETIME_FORMAT.BE_DATE_FORMAT),
                  timestamp: newDate.valueOf(),
                  year: newDate.year(),
                  month: newDate.month() + 1,
                  day: 1,
                });
              }
            }}
            className="calendar-nav-btn"
          >
            ←
          </button>
          <h3>{baseDate.format('MMMM YYYY')}</h3>
          <button 
            onClick={() => {
              const newDate = baseDate.clone().add(1, 'month');
              if (mode === 'RANGE') {
                setSelectedDayRange({ ...selectedDayRange, dateString: newDate.format(DATETIME_FORMAT.BE_DATE_FORMAT) });
              } else {
                setSelected({
                  dateString: newDate.format(DATETIME_FORMAT.BE_DATE_FORMAT),
                  timestamp: newDate.valueOf(),
                  year: newDate.year(),
                  month: newDate.month() + 1,
                  day: 1,
                });
              }
            }}
            className="calendar-nav-btn"
          >
            →
          </button>
        </div>

        <div className="calendar-weekdays">
          {weekDays.map(day => (
            <div key={day} className="calendar-weekday">{day}</div>
          ))}
        </div>

        <div className="calendar-days">
          {days.map(day => {
            const dayString = day.format(DATETIME_FORMAT.BE_DATE_FORMAT);
            const isCurrentMonth = day.month() === baseDate.month();
            const isSelected = mode === 'RANGE' 
              ? (markedDates.has(dayString) || selectedDayRange.dateString === dayString)
              : selected.dateString === dayString;
            const isToday = day.isSame(moment(), 'day');
            const isDisabled = !canNext && day.isAfter(moment(), 'day');

            return (
              <button
                key={dayString}
                onClick={() => !isDisabled && handleDayPress(dayString)}
                disabled={isDisabled}
                className={`calendar-day 
                  ${isCurrentMonth ? 'current-month' : 'other-month'}
                  ${isSelected ? 'selected' : ''}
                  ${isToday ? 'today' : ''}
                  ${isDisabled ? 'disabled' : ''}
                `}
              >
                {day.date()}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const renderMonthPicker = () => {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    
    return (
      <div className="month-picker">
        <div className="month-header">
          <button 
            onClick={() => {
              const newYear = selected.year - 1;
              setSelected({ ...selected, year: newYear });
            }}
            className="calendar-nav-btn"
          >
            ←
          </button>
          <h3>{selected.year}</h3>
          <button 
            onClick={() => {
              const newYear = selected.year + 1;
              setSelected({ ...selected, year: newYear });
            }}
            className="calendar-nav-btn"
          >
            →
          </button>
        </div>
        
        <div className="months-grid">
          {months.map((month, index) => (
            <button
              key={month}
              onClick={() => setSelected({
                dateString: `${selected.year}-${(index + 1).toString().padStart(2, '0')}-01`,
                timestamp: moment(`${selected.year}-${(index + 1).toString().padStart(2, '0')}-01`).valueOf(),
                year: selected.year,
                month: index + 1,
                day: 1,
              })}
              className={`month-btn ${selected.month === index + 1 ? 'selected' : ''}`}
            >
              {month}
            </button>
          ))}
        </div>
      </div>
    );
  };

  const renderYearPicker = () => {
    const currentYear = moment().year();
    const startYear = Math.floor(selected.year / 12) * 12;
    const years = Array.from({ length: 12 }, (_, i) => startYear + i);

    return (
      <div className="year-picker">
        <div className="year-header">
          <button 
            onClick={() => setSelected({ ...selected, year: startYear - 12 })}
            className="calendar-nav-btn"
          >
            ←
          </button>
          <h3>{startYear} - {startYear + 11}</h3>
          <button 
            onClick={() => setSelected({ ...selected, year: startYear + 12 })}
            disabled={!canNext && startYear + 12 >= currentYear}
            className="calendar-nav-btn"
          >
            →
          </button>
        </div>
        
        <div className="years-grid">
          {years.map(year => (
            <button
              key={year}
              onClick={() => setSelected({
                dateString: `${year}-01-01`,
                timestamp: moment(`${year}-01-01`).valueOf(),
                year,
                month: 1,
                day: 1,
              })}
              className={`year-btn ${selected.year === year ? 'selected' : ''}`}
              disabled={!canNext && year > currentYear}
            >
              {year}
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        {mode === 'DATE' && renderCalendar()}
        {mode === 'MONTH' && renderMonthPicker()}
        {mode === 'RANGE' && renderCalendar()}
        {mode === 'DOB' && (
          <>
            {showYear ? (
              renderYearPicker()
            ) : (
              <>
                <div className="calendar-header">
                  <button 
                    onClick={() => setShowYear(true)}
                    className="year-toggle-btn"
                  >
                    Year
                  </button>
                  <h3>{moment(selected.dateString).format('MMMM YYYY')}</h3>
                </div>
                {renderCalendar()}
              </>
            )}
          </>
        )}

        <div className="modal-actions">
          <button
            onClick={() => {
              setShowYear(false);
              onClose();
            }}
            className="btn btn-outline"
          >
            {cancelText}
          </button>
          <button
            onClick={() => {
              if (mode === 'RANGE') {
                onConfirm(selectedDayRange);
              } else {
                onConfirm(selected);
              }
              if (mode === 'DOB') {
                showYear ? setShowYear(false) : onClose();
              } else {
                onClose();
              }
            }}
            className="btn btn-primary"
            disabled={mode === 'RANGE' && !selectedDayRange?.endDateString}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default CalendarPicker;
