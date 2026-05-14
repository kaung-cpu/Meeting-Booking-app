# Meeting booking app

Simple full-stack demo: **React** (Vite + TypeScript) + **Node.js** (Express + Apollo GraphQL + Socket.io).

## Stack (learning goals)

- **react-hook-form** — form state and validation
- **Apollo Client / Apollo Server** — GraphQL queries and mutations
- **Socket.io** — realtime events (`meeting:created`, `meeting:cancelled`) with `refetch()` on the client
- **moment** — parse/format times; convert `datetime-local` to ISO on the client; validate ranges on the server
- **lodash** — `debounce` (search) on the client; `sortBy` (meetings by start time) on the server

## Run

From the repo root:

```bash
npm install
npm run dev
```

- App: `http://localhost:5173`
- GraphQL: `http://localhost:4000/graphql`

Data is **in-memory** on the server (lost on restart).

## Flow (short)

1. User submits the form → **React Hook Form** runs validation → **Apollo** calls `createMeeting`.
2. Server checks overlap, saves the meeting, **emits** a Socket.io event.
3. All connected clients **listen** and **refetch** the `meetings` query so the list stays in sync.

## Calendar (availability)

The month grid uses your **local timezone**. Each day is classified for a fixed work window (**9:00–17:00** local), defined in `client/src/utils/calendarAvailability.ts`:

- **Free** — no meeting time overlaps that window.
- **Partial** — some time is booked but gaps remain inside 9–5.
- **Fully booked** — merged meeting intervals cover the entire 9–5 window (overlaps are merged first).

Click a day to **filter** the meetings list to that calendar day (click again to clear). Search and day filter work together.

## Work hours when booking

Bookings must stay within **9:00–17:00** wall clock in the user’s timezone. If the **end** time is after 17:00, the API returns: **Pick a time before the work day ends.** The client also validates this with React Hook Form before calling the server.

The mutation sends `timeZone` (IANA id from `Intl.DateTimeFormat().resolvedOptions().timeZone`) so the server applies the same wall-clock rules.
