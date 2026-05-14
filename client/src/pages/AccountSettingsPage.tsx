import moment from "moment";
import { useMemo } from "react";

import { useQuery } from "@apollo/client/react";

import { GET_CANCELLED_MEETINGS, GET_MEETINGS } from "../graphql/meetings";

import { getSocket } from "../services/socket";
import { useEffect } from "react";

type Meeting = {
  id: string;
  title: string;
  hostName: string;
  startAt: string;
  endAt: string;
  createdAt: string;
  cancelledAt?: string | null;
  inviteEmails?: string[];
  createdBy: {
    id: string;
    email: string;
    name: string;
    role: string;
  };
};

type Props = {};

export default function AccountSettingsPage({}: Props) {
  const { data: upcomingData, loading: upcomingLoading, error: upcomingError, refetch: refetchUpcoming } = useQuery<{ meetings: Meeting[] }>(
    GET_MEETINGS,
  );

  const {
    data: cancelledData,
    loading: cancelledLoading,
    error: cancelledError,
    refetch: refetchCancelled,
  } = useQuery<{ cancelledMeetings: Meeting[] }>(GET_CANCELLED_MEETINGS);

  const meetings = upcomingData?.meetings ?? [];
  const cancelledMeetings = cancelledData?.cancelledMeetings ?? [];

  // Simple: treat anything in GET_MEETINGS as upcoming/future for this demo.
  const nowIso = moment().toISOString();
  const upcoming = useMemo(
    () => meetings.filter((m) => moment(m.startAt).toISOString() >= nowIso),
    [meetings, nowIso],
  );

  const cancelled = useMemo(() => cancelledMeetings, [cancelledMeetings]);

  useEffect(() => {
    const socket = getSocket();
    const onAny = () => {
      refetchUpcoming();
      refetchCancelled();
    };
    socket.on("meeting:created", onAny);
    socket.on("meeting:cancelled", onAny);
    return () => {
      socket.off("meeting:created", onAny);
      socket.off("meeting:cancelled", onAny);
    };
  }, [refetchUpcoming, refetchCancelled]);

  return (
    <div className="page">

      <header className="header">
        <h1>Account Settings</h1>
        <p className="muted">Bookings made, upcoming, and cancelled (demo)</p>
      </header>

      <div className="grid">
        <section className="card">
          <h2>Bookings made</h2>
          {upcomingLoading && <div className="muted">Loading…</div>}
          {upcomingError && <div className="error">{upcomingError.message}</div>}
          <div className="stack">
            {upcoming.map((m) => (
              <div key={m.id} className="meeting">
                <div className="meetingTitle">
                  <strong>{m.title}</strong>
                </div>
                <div className="muted">Host: {m.hostName}</div>
                <div className="muted">
                  {moment(m.startAt).format("YYYY-MM-DD HH:mm")} →{" "}
                  {moment(m.endAt).format("HH:mm")}
                </div>
              </div>
            ))}
            {!upcomingLoading && upcoming.length === 0 && (
              <div className="muted">No upcoming bookings.</div>
            )}
          </div>
        </section>

        <section className="card">
          <h2>Cancelled bookings</h2>
          {cancelledLoading && <div className="muted">Loading…</div>}
          {cancelledError && <div className="error">{cancelledError.message}</div>}
          <div className="stack">
            {cancelled.map((m) => (
              <div key={m.id} className="meeting">
                <div className="meetingTitle">
                  <strong>{m.title}</strong>
                </div>
                <div className="muted">Host: {m.hostName}</div>
                <div className="muted">
                  {moment(m.startAt).format("YYYY-MM-DD HH:mm")} →{" "}
                  {moment(m.endAt).format("HH:mm")}
                </div>
                <div className="muted">Cancelled: {m.cancelledAt ? moment(m.cancelledAt).format("YYYY-MM-DD HH:mm") : "—"}</div>
              </div>
            ))}
            {!cancelledLoading && cancelled.length === 0 && (
              <div className="muted">No cancelled bookings.</div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

