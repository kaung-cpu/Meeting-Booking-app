import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import moment from "moment";
import _ from "lodash";

import "../App.css";

import {
  CANCEL_MEETING,
  CREATE_MEETING,
  GET_CANCELLED_MEETINGS,
  GET_MEETINGS,
} from "../graphql/meetings";
import { useSettings } from "../context/SettingsContext";
import { Wizard } from "../components/common/Wizard";
import { bookingSteps } from "../components/booking/bookingSteps";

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

export default function BookingPage() {
  const [,] = [useSettings()];
  const [createMeeting] = useMutation(CREATE_MEETING);
  const [cancelMeeting] = useMutation(CANCEL_MEETING);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");

  const { data, loading, error, refetch } = useQuery<{ meetings: Meeting[] }>(GET_MEETINGS);
  useQuery(GET_CANCELLED_MEETINGS);

  const meetings = data?.meetings ?? [];

  const debouncedSetSearch = useMemo(
    () => _.debounce((v: string) => setSearch(v), 250),
    [],
  );

  useEffect(() => {
    debouncedSetSearch(searchInput.trim());
    return () => debouncedSetSearch.cancel();
  }, [searchInput, debouncedSetSearch]);

  const handleWizardComplete = async (bookingData: any) => {
    try {
      const inviteEmails = bookingData.inviteEmails
        ? bookingData.inviteEmails.split(",").map((e: string) => e.trim()).filter(Boolean)
        : [];

      const input = {
        title: bookingData.title,
        hostName: bookingData.hostName,
        startAt: moment(bookingData.startAtLocal).toISOString(),
        endAt: moment(bookingData.endAtLocal).toISOString(),
        inviteEmails,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone, // Add required timezone field
      };

      console.log('Creating meeting with input:', input);
      await createMeeting({ variables: { input } });
      alert('Meeting booked successfully!');
      refetch();
    } catch (e) {
      console.error('Booking error:', e);
      alert('Booking failed. Please try again.');
    }
  };

  return (
    <div className="page">
      <section className="card">
        <h2>Book a Meeting</h2>
        <Wizard
          steps={bookingSteps}
          onComplete={handleWizardComplete}
          resetOnComplete={true}
        />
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

        {loading && <div className="muted">Loading meetings…</div>}
        {error && <div className="error">{error.message}</div>}

        <div className="meetingsList">
          {meetings
            .filter((meeting) =>
              search
                ? meeting.title.toLowerCase().includes(search.toLowerCase()) ||
                  meeting.hostName.toLowerCase().includes(search.toLowerCase())
                : true
            )
            .map((meeting) => (
              <div key={meeting.id} className="meetingItem">
                <div>
                  <strong>{meeting.title}</strong>
                  <div className="muted">
                    Host: {meeting.hostName} •{" "}
                    {moment(meeting.startAt).format("YYYY-MM-DD HH:mm")} -{" "}
                    {moment(meeting.endAt).format("HH:mm")}
                  </div>
                  {meeting.inviteEmails && meeting.inviteEmails.length > 0 && (
                    <div className="muted">Invites: {meeting.inviteEmails.join(", ")}</div>
                  )}
                </div>
                <button
                  className="btn"
                  onClick={async () => {
                    if (confirm("Cancel this meeting?")) {
                      await cancelMeeting({ variables: { id: meeting.id } });
                      refetch();
                    }
                  }}
                >
                  Cancel
                </button>
              </div>
            ))}

          {!loading && meetings.filter((meeting) =>
            search
              ? meeting.title.toLowerCase().includes(search.toLowerCase()) ||
                meeting.hostName.toLowerCase().includes(search.toLowerCase())
              : true
          ).length === 0 && (
            <div className="muted">
              {search ? "No meetings found with current search." : "No meetings yet."}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

