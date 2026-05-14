import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import moment from "moment";
import _ from "lodash";

import "../App.css";
import { getSocket } from "../services/socket";
import {
  CANCEL_MEETING,
  GET_MEETINGS,
} from "../graphql/meetings";
import { MonthCalendar } from "../components/MonthCalendar";
import CalendarPicker from "../components/CalendarPicker";
import { meetingsOverlappingLocalDay } from "../utils/calendarAvailability";

type Meeting = {
  id: string;
  title: string;
  hostName: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  inviteEmails?: string[];
  createdBy: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
};

export default function CalendarPage() {
  const { data, loading, error, refetch } = useQuery<{ meetings: Meeting[] }>(
    GET_MEETINGS,
  );

  // Cancelled meetings are not needed for calendar UI itself

  const [cancelMeeting] = useMutation(CANCEL_MEETING);

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => moment().startOf("month"));
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);
  const [showCalendarPicker, setShowCalendarPicker] = useState(false);
  const [calendarPickerMode, setCalendarPickerMode] = useState<'DATE' | 'MONTH' | 'RANGE' | 'DOB'>('DATE');

  const meetings = data?.meetings ?? [];

  const debouncedSetSearch = useMemo(
    () => _.debounce((v: string) => setSearch(v), 250),
    [],
  );

  const handleCalendarConfirm = (date: any) => {
    if (calendarPickerMode === 'DATE') {
      setSelectedDayKey(date.dateString);
      setCalendarMonth(moment(date.dateString).startOf('month'));
    } else if (calendarPickerMode === 'MONTH') {
      setCalendarMonth(moment(`${date.year}-${date.month}-01`).startOf('month'));
    } else if (calendarPickerMode === 'RANGE') {
      // Handle range selection - you could filter meetings by date range
      console.log('Range selected:', date);
    } else if (calendarPickerMode === 'DOB') {
      setSelectedDayKey(date.dateString);
      setCalendarMonth(moment(date.dateString).startOf('month'));
    }
    setShowCalendarPicker(false);
  };

  useEffect(() => {
    debouncedSetSearch(searchInput.trim());
    return () => debouncedSetSearch.cancel();
  }, [searchInput, debouncedSetSearch]);

  const filteredMeetings = useMemo(() => {
    if (!search) return meetings;
    const q = search.toLowerCase();
    return meetings.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.hostName.toLowerCase().includes(q),
    );
  }, [meetings, search]);

  const displayedMeetings = useMemo(() => {
    if (!selectedDayKey) return filteredMeetings;
    const onDay = meetingsOverlappingLocalDay(meetings, selectedDayKey);
    const idSet = new Set(onDay.map((m) => (m as Meeting).id));
    return filteredMeetings.filter((m) => idSet.has(m.id));
  }, [filteredMeetings, meetings, selectedDayKey]);

  useEffect(() => {
    const socket = getSocket();
    const onCreated = () => refetch();
    const onCancelled = () => refetch();

    socket.on("meeting:created", onCreated);
    socket.on("meeting:cancelled", onCancelled);

    return () => {
      socket.off("meeting:created", onCreated);
      socket.off("meeting:cancelled", onCancelled);
    };
  }, [refetch]);

  return (
    <div className="page">
      <header className="header">
        <h1>Meeting Calendar</h1>
        <p className="muted">View and manage all meetings</p>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Meetings</h2>

          <div className="toolbar">
            <input
              placeholder="Search meetings…"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          {loading && <div className="muted">Loading…</div>}
          {error && <div className="error">{error.message}</div>}

          <div className="stack">
            {displayedMeetings.map((m) => (
              <div key={m.id} className="meeting">
                <div className="meetingTitle">
                  <strong>{m.title}</strong>
                  <button
                    className="btn"
                    type="button"
                    onClick={async () => {
                      await cancelMeeting({ variables: { id: m.id } });
                      await refetch();
                    }}
                  >
                    Cancel
                  </button>
                </div>
                <div className="muted">Host: {m.hostName}</div>
                <div className="muted">
                  Created by: {m.createdBy?.name ?? "Unknown"}
                </div>
                <div className="muted">
                  {moment(m.startAt).format("YYYY-MM-DD HH:mm")} →{" "}
                  {moment(m.endAt).format("HH:mm")}
                </div>
                {!!m.inviteEmails?.length && (
                  <div className="muted">Invites: {m.inviteEmails.join(", ")}</div>
                )}
              </div>
            ))}

            {!loading && displayedMeetings.length === 0 && (
              <div className="muted">
                {selectedDayKey
                  ? "No meetings on this day (with current search)."
                  : "No meetings yet."}
              </div>
            )}
          </div>
        </section>

        {selectedDayKey && (
          <section className="card" style={{ 
            background: 'color-mix(in srgb, var(--accent-bg) 30%, transparent)',
            border: '1px solid var(--accent-border)'
          }}>
            <h3>Meetings for {moment(selectedDayKey).format('MMMM D, YYYY')}</h3>
            {meetingsOverlappingLocalDay(meetings, selectedDayKey).length === 0 ? (
              <div className="muted" style={{ textAlign: 'center', padding: '20px' }}>
                No meetings scheduled for this day.
              </div>
            ) : (
              <div className="meetingsList">
                {meetingsOverlappingLocalDay(meetings, selectedDayKey)
                  .sort((a, b) => moment(a.startAt).diff(moment(b.startAt)))
                  .map((meeting) => (
                    <div key={meeting.id} className="meetingItem" style={{
                      background: 'var(--bg)',
                      border: '1px solid var(--border)',
                      borderRadius: '8px',
                      padding: '15px',
                      marginBottom: '10px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      transition: 'transform 0.2s ease'
                    }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 'bold', marginBottom: '5px', color: 'var(--accent)' }}>
                          {meeting.title}
                        </div>
                        <div className="muted" style={{ marginBottom: '3px' }}>
                          📍 Host: {meeting.hostName}
                        </div>
                        <div className="muted" style={{ marginBottom: '3px' }}>
                          ⏰ {moment(meeting.startAt).format('HH:mm')} - {moment(meeting.endAt).format('HH:mm')}
                        </div>
                        {meeting.inviteEmails && meeting.inviteEmails.length > 0 && (
                          <div className="muted" style={{ fontSize: '12px' }}>
                            👥 {meeting.inviteEmails.length} invitee(s)
                          </div>
                        )}
                      </div>
                      <div style={{ 
                        padding: '4px 8px',
                        borderRadius: '4px',
                        fontSize: '11px',
                        background: '#22c55e',
                        color: 'white',
                        fontWeight: 'bold'
                      }}>
                        {moment(meeting.startAt).format('HH:mm')}
                      </div>
                    </div>
                  ))}
              </div>
            )}
            <div style={{ marginTop: '15px', textAlign: 'center' }}>
              <button 
                className="btn" 
                onClick={() => setSelectedDayKey(null)}
                style={{ fontSize: '14px' }}
              >
                Clear Selection
              </button>
            </div>
          </section>
        )}
      </div>

      <section className="card calCard">
        <div className="calendar-controls">
          <div className="calendar-buttons">
            <button 
              className="btn"
              onClick={() => {
                setCalendarPickerMode('DATE');
                setShowCalendarPicker(true);
              }}
            >
              📅 Pick Date
            </button>
            <button 
              className="btn"
              onClick={() => {
                setCalendarPickerMode('MONTH');
                setShowCalendarPicker(true);
              }}
            >
              📆 Pick Month
            </button>
            <button 
              className="btn"
              onClick={() => {
                setCalendarPickerMode('RANGE');
                setShowCalendarPicker(true);
              }}
            >
              📊 Pick Range
            </button>
          </div>
        </div>
        
        <MonthCalendar
          meetings={meetings}
          month={calendarMonth}
          onPrevMonth={() => setCalendarMonth((m) => m.clone().subtract(1, "month"))}
          onNextMonth={() => setCalendarMonth((m) => m.clone().add(1, "month"))}
          selectedDayKey={selectedDayKey}
          onSelectDay={setSelectedDayKey}
        />
      </section>

      <CalendarPicker
        mode={calendarPickerMode}
        visible={showCalendarPicker}
        selectedDate={selectedDayKey ? moment(selectedDayKey) : moment()}
        onClose={() => setShowCalendarPicker(false)}
        onConfirm={handleCalendarConfirm}
      />
    </div>
  );
}
