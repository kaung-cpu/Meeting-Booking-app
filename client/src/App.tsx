import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery } from "@apollo/client/react";
import moment from "moment";
import _ from "lodash";
import "./App.css";
import { getSocket } from "./services/socket";
import { CANCEL_MEETING, CREATE_MEETING, GET_MEETINGS } from "./graphql/meetings";

import { MonthCalendar } from "./components/MonthCalendar";
import { meetingsOverlappingLocalDay } from "./utils/calendarAvailability";
import { validateEndWallTime, validateStartWallTime } from "./utils/workHours";
import { useSettings } from "./context/SettingsContext";

type Meeting = {
  id: string;
  title: string;
  hostName: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  createdBy: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
};

type FormValues = {
  title: string;
  hostName: string;
  startAtLocal: string; // from <input type="datetime-local" />
  endAtLocal: string;
};

function toIsoFromLocal(value: string) {
  // value like "2026-05-09T18:30"
  return moment(value).toISOString();
}

export default function App() {
  const settings = useSettings();
  const { data, loading, error, refetch } = useQuery<{ meetings: Meeting[] }>(
    GET_MEETINGS,
  );

  const [createMeeting, createState] = useMutation(CREATE_MEETING);
  const [cancelMeeting] = useMutation(CANCEL_MEETING);

  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => moment().startOf("month"));
  const [selectedDayKey, setSelectedDayKey] = useState<string | null>(null);

  const meetings = data?.meetings ?? [];

  // lodash: debounced search to avoid filtering on every keystroke
  const debouncedSetSearch = useMemo(
    () => _.debounce((v: string) => setSearch(v), 250),
    [],
  );

  useEffect(() => {
    debouncedSetSearch(searchInput.trim());
    return () => debouncedSetSearch.cancel();
  }, [searchInput, debouncedSetSearch]);

  const filteredMeetings = useMemo(() => {
    if (!search) return meetings;
    const q = search.toLowerCase();
    return meetings.filter(
      (m: Meeting) =>
        m.title.toLowerCase().includes(q) || m.hostName.toLowerCase().includes(q),
    );
  }, [meetings, search]);

  const displayedMeetings = useMemo(() => {
    if (!selectedDayKey) return filteredMeetings;
    const onDay = meetingsOverlappingLocalDay(meetings, selectedDayKey);
    const idSet = new Set(onDay.map((m) => (m as Meeting).id));
    return filteredMeetings.filter((m) => idSet.has(m.id));
  }, [filteredMeetings, meetings, selectedDayKey]);

  // socket: listen realtime events and refetch the list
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

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    setError,
  } = useForm<FormValues>({
    defaultValues: {
      title: "",
      hostName: "",
      startAtLocal: "",
      endAtLocal: "",
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    try {
      // Quick client guard for workday selection (user’s local calendar day).
      if (settings) {
        const startLocal = moment(values.startAtLocal);
        const dow = startLocal.day(); // 0=Sun
        if (!settings.workDays.includes(dow)) {
          setError("startAtLocal", {
            type: "validate",
            message: "That day is not bookable (non-workday).",
          });
          return;
        }
      }

      await createMeeting({
        variables: {
          input: {
            title: values.title,
            hostName: values.hostName,
            startAt: toIsoFromLocal(values.startAtLocal),
            endAt: toIsoFromLocal(values.endAtLocal),
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          },
        },
      });
      reset();
      await refetch();
    } catch (e: unknown) {
      const gqlMsg =
        e &&
        typeof e === "object" &&
        "graphQLErrors" in e &&
        Array.isArray((e as { graphQLErrors: { message?: string }[] }).graphQLErrors)
          ? (e as { graphQLErrors: { message?: string }[] }).graphQLErrors[0]
              ?.message
          : undefined;
      setError("root", {
        type: "server",
        message:
          gqlMsg ??
          (e instanceof Error ? e.message : "Could not create the meeting."),
      });
    }
  });

  return (
    <div className="page">
      <header className="header">
        <h1>Meeting Booking (Demo)</h1>
        <p className="muted">
          React Hook Form + Apollo GraphQL + Socket.io + Moment + Lodash
        </p>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Book a meeting</h2>
          <p className="muted formHint">
            Start and end must fall within <strong>9:00–17:00</strong> in your local time.
            Ending after 17:00 is not allowed.
          </p>
          <form onSubmit={onSubmit}>
            <div className="row">
              <label>Title</label>
              <input
                placeholder="e.g. Weekly sync"
                {...register("title", { required: "Title is required" })}
              />
            </div>
            {errors.title && <div className="error">{errors.title.message}</div>}

            <div className="row">
              <label>Host</label>
              <input
                placeholder="Host name"
                {...register("hostName", { required: "Host name is required" })}
              />
            </div>
            {errors.hostName && (
              <div className="error">{errors.hostName.message}</div>
            )}

            <div className="row">
              <label>Start</label>
              <input
                type="datetime-local"
                {...register("startAtLocal", {
                  required: "Start time is required",
                  validate: (v) => validateStartWallTime(v, settings),
                })}
              />
            </div>
            {errors.startAtLocal && (
              <div className="error">{errors.startAtLocal.message}</div>
            )}

            <div className="row">
              <label>End</label>
              <input
                type="datetime-local"
                {...register("endAtLocal", {
                  required: "End time is required",
                  validate: (v) => validateEndWallTime(v, settings),
                })}
              />
            </div>
            {errors.endAtLocal && (
              <div className="error">{errors.endAtLocal.message}</div>
            )}

            {errors.root?.message && <div className="error">{errors.root.message}</div>}

            <div className="actions">
              <button className="btn" type="button" onClick={() => reset()}>
                Clear
              </button>
              <button className="btn primary" type="submit" disabled={createState.loading}>
                {createState.loading ? "Booking…" : "Book"}
              </button>
            </div>
          </form>
        </section>

        <section className="card">
          <h2>Meetings</h2>

          <div className="toolbar">
            <input
              placeholder="Search (lodash debounced)…"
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
      </div>

      <section className="card calCard">
        <MonthCalendar
          meetings={meetings}
          month={calendarMonth}
          onPrevMonth={() => setCalendarMonth((m) => m.clone().subtract(1, "month"))}
          onNextMonth={() => setCalendarMonth((m) => m.clone().add(1, "month"))}
          selectedDayKey={selectedDayKey}
          onSelectDay={setSelectedDayKey}
        />
      </section>
    </div>
  );
}
