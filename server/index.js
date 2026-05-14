const http = require("node:http");

const cors = require("cors");
const express = require("express");
const { ApolloServer } = require("@apollo/server");
const { expressMiddleware } = require("@as-integrations/express4");
const { v4: uuidv4 } = require("uuid");
const moment = require("moment");
const _ = require("lodash");
const { Server: SocketIOServer } = require("socket.io");
const { assertWorkDayWallClocks } = require("./workHours");
const { getSettings, updateSettings } = require("./settings");
const {
  signToken,
  getUserFromAuthHeader,
  hashPassword,
  verifyPassword,
} = require("./auth");

/**
 * In-memory store (for learning/demo).
 * In real apps, replace with a DB (Postgres, Mongo, etc.).
 */
const meetings = [];
const cancelledMeetings = [];
const users = [];
const slots = [];
const locations = [];


function requireAuth(user) {
  if (!user) throw new Error("Not authenticated");
}

function requireAdmin(user) {
  requireAuth(user);
  if (user.role !== "ADMIN") throw new Error("Not authorized");
}

const typeDefs = /* GraphQL */ `
  type User {
    id: ID!
    email: String!
    name: String!
    role: String!
  }

  type AuthPayload {
    token: String!
    user: User!
  }

  type Meeting {
    id: ID!
    title: String!
    hostName: String!
    startAt: String!
    endAt: String!
    createdAt: String!
    """ISO string when the meeting was cancelled."""
    cancelledAt: String
    """Emails of users invited to the meeting (best-effort, demo only)."""
    inviteEmails: [String!]!
    createdBy: User!
  }

  input CreateMeetingInput {
    title: String!
    hostName: String!
    startAt: String!
    endAt: String!
    """IANA timezone from the browser, e.g. Asia/Bangkok — used for 9–17 work-hour checks."""
    timeZone: String!
    """Emails of invitees for the meeting."""
    inviteEmails: [String!]!
  }


  type Settings {
    workDays: [Int!]!
    workStartHour: Int!
    workEndHour: Int!
  }

  input UpdateSettingsInput {
    workDays: [Int!]
    workStartHour: Int
    workEndHour: Int
  }

  type Location {
    id: ID!
    name: String!
    description: String
    capacity: Int
    equipment: [String!]!
    createdAt: String!
  }

  type Slot {
    id: ID!
    startTime: String!
    endTime: String!
    date: String!
    isBooked: Boolean!
    meetingId: String
    location: String!
  }

  input CreateSlotInput {
    startTime: String!
    endTime: String!
    date: String!
    location: String!
  }

  input CreateBulkSlotsInput {
    slots: [CreateSlotInput!]!
  }

  input UpdateSlotInput {
    startTime: String
    endTime: String
    date: String
    location: String
  }

  input CreateLocationInput {
    name: String!
    description: String
    capacity: Int
    equipment: [String!]!
  }

  input UpdateLocationInput {
    name: String
    description: String
    capacity: Int
    equipment: [String!]!
  }

  type Query {
    meetings: [Meeting!]!
    cancelledMeetings: [Meeting!]!
    me: User
    settings: Settings!
    slots(startDate: String!, endDate: String!): [Slot!]!
    locations: [Location!]!
  }


  type Mutation {
    register(email: String!, password: String!, name: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createMeeting(input: CreateMeetingInput!): Meeting!
    cancelMeeting(id: ID!): Boolean!
    updateSettings(input: UpdateSettingsInput!): Settings!
    createSlot(input: CreateSlotInput!): Slot!
    createBulkSlots(input: CreateBulkSlotsInput!): [Slot!]!
    deleteSlot(id: ID!): Boolean!
    updateSlot(id: ID!, input: UpdateSlotInput!): Slot!
    createLocation(input: CreateLocationInput!): Location!
    updateLocation(id: ID!, input: UpdateLocationInput!): Location!
    deleteLocation(id: ID!): Location!
  }
`;


function overlaps(aStart, aEnd, bStart, bEnd) {
  // overlap if a starts before b ends AND a ends after b starts
  return aStart.isBefore(bEnd) && aEnd.isAfter(bStart);
}

function validateMeetingInput(input) {
  if (!Array.isArray(input.inviteEmails)) {
    // GraphQL requires [String!]!, but keep server tolerant for demo.
    input.inviteEmails = [];
  }

  const start = moment(input.startAt, moment.ISO_8601, true);

  const end = moment(input.endAt, moment.ISO_8601, true);
  if (!start.isValid() || !end.isValid()) {
    throw new Error("startAt/endAt must be valid ISO strings");
  }
  if (!end.isAfter(start)) {
    throw new Error("endAt must be after startAt");
  }
  if (!input.timeZone || typeof input.timeZone !== "string") {
    throw new Error("timeZone is required (IANA name from the client)");
  }
  const settings = getSettings();
  assertWorkDayWallClocks(input.startAt, input.endAt, input.timeZone.trim(), settings);
  return { start, end };
}

const resolvers = {
  Meeting: {
    createdBy: (m) => users.find((u) => u.id === m.createdByUserId) ?? null,
  },

  Query: {
    meetings: () => _.sortBy(meetings, (m) => m.startAt),
    cancelledMeetings: () => _.sortBy(cancelledMeetings, (m) => m.startAt),

    me: (_p, _a, ctx) => ctx.user,
    settings: () => getSettings(),
    slots: (_p, { startDate, endDate }) => {
      const start = moment(startDate, moment.ISO_8601, true);
      const end = moment(endDate, moment.ISO_8601, true);
      
      if (!start.isValid() || !end.isValid()) {
        throw new Error("Invalid date format");
      }
      
      return slots.filter(slot => {
        const slotDate = moment(slot.date, "YYYY-MM-DD", true);
        return slotDate.isSameOrAfter(start) && slotDate.isSameOrBefore(end);
      });
    },

    locations: () => _.sortBy(locations, (l) => l.createdAt),
  },
  Mutation: {
    register: async (_p, { email, password, name }) => {
      const normalized = String(email).trim().toLowerCase();
      if (!normalized || !password || !name) throw new Error("Invalid input");
      const exists = users.some((u) => u.email === normalized);
      if (exists) throw new Error("Email already in use");
      const user = {
        id: uuidv4(),
        email: normalized,
        name: String(name).trim(),
        role: users.length === 0 ? "ADMIN" : "USER", // first user becomes ADMIN (demo)
        passwordHash: await hashPassword(String(password)),
      };
      users.push(user);
      return { token: signToken(user), user };
    },
    login: async (_p, { email, password }) => {
      const normalized = String(email).trim().toLowerCase();
      const user = users.find((u) => u.email === normalized);
      if (!user) throw new Error("Invalid email or password");
      const ok = await verifyPassword(String(password), user.passwordHash);
      if (!ok) throw new Error("Invalid email or password");
      return { token: signToken(user), user };
    },
    createMeeting: (_, { input }, ctx) => {
      requireAuth(ctx.user);
      const { start, end } = validateMeetingInput(input);

      // NOTE: We validate workdays on the client (user’s local calendar).


      // Server keeps this lightweight demo and focuses on auth + work-hour window.

      const conflict = meetings.find((m) =>


        overlaps(
          start,
          end,
          moment(m.startAt, moment.ISO_8601, true),
          moment(m.endAt, moment.ISO_8601, true),
        ),
      );
      if (conflict) {
        throw new Error("Time conflict with existing meeting");
      }

      const inviteEmails = Array.isArray(input.inviteEmails) ? input.inviteEmails : [];

      const meeting = {
        id: uuidv4(),
        title: input.title.trim(),
        hostName: input.hostName.trim(),
        startAt: start.toISOString(),
        endAt: end.toISOString(),
        createdAt: moment().toISOString(),
        createdByUserId: ctx.user.id,
        inviteEmails: inviteEmails.map((e) => String(e).trim()).filter(Boolean),
      };


      meetings.push(meeting);

      // Socket event for realtime updates (simple + explicit for learning).
      ctx.io.emit("meeting:created", meeting);

      return meeting;
    },
    cancelMeeting: (_, { id }, ctx) => {
      requireAuth(ctx.user);
      const idx = meetings.findIndex((m) => m.id === id);
      if (idx === -1) return false;
      if (
        meetings[idx].createdByUserId !== ctx.user.id &&
        ctx.user.role !== "ADMIN"
      ) {
        throw new Error("Not authorized");
      }

      const [removed] = meetings.splice(idx, 1);
      const cancelled = {
        ...removed,
        cancelledAt: moment().toISOString(),
      };
      cancelledMeetings.push(cancelled);

      ctx.io.emit("meeting:cancelled", { id: cancelled.id });
      return true;
    },

    updateSettings: (_p, { input }, ctx) => {
      requireAdmin(ctx.user);
      const next = {};
      if (input.workDays) {
        const dedup = Array.from(new Set(input.workDays));
        const cleaned = dedup.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
        if (cleaned.length === 0) throw new Error("workDays must include at least 1 day");
        next.workDays = cleaned;
      }
      if (typeof input.workStartHour === "number") {
        if (!Number.isInteger(input.workStartHour) || input.workStartHour < 0 || input.workStartHour > 23) {
          throw new Error("workStartHour must be 0..23");
        }
        next.workStartHour = input.workStartHour;
      }
      if (typeof input.workEndHour === "number") {
        if (!Number.isInteger(input.workEndHour) || input.workEndHour < 0 || input.workEndHour > 23) {
          throw new Error("workEndHour must be 0..23");
        }
        next.workEndHour = input.workEndHour;
      }
      const cur = getSettings();
      if (
        (next.workStartHour ?? cur.workStartHour) >=
        (next.workEndHour ?? cur.workEndHour)
      ) {
        throw new Error("workStartHour must be < workEndHour");
      }

      const updated = updateSettings(next);
      ctx.io.emit("settings:updated", updated);
      return updated;
    },

    createSlot: (_p, { input }, ctx) => {
      requireAdmin(ctx.user);
      
      if (!input.startTime || !input.endTime || !input.date || !input.location) {
        throw new Error("All slot fields are required");
      }
      
      const slot = {
        id: uuidv4(),
        startTime: input.startTime,
        endTime: input.endTime,
        date: input.date,
        isBooked: false,
        meetingId: null,
        location: input.location,
      };
      
      slots.push(slot);
      ctx.io.emit("slot:created", slot);
      return slot;
    },

    createBulkSlots: (_p, { input }, ctx) => {
      requireAdmin(ctx.user);
      
      if (!input.slots || !Array.isArray(input.slots)) {
        throw new Error("Slots array is required");
      }
      
      const createdSlots = [];
      
      for (const slotInput of input.slots) {
        if (!slotInput.startTime || !slotInput.endTime || !slotInput.date || !slotInput.location) {
          throw new Error("All slot fields are required for each slot");
        }
        
        const slot = {
          id: uuidv4(),
          startTime: slotInput.startTime,
          endTime: slotInput.endTime,
          date: slotInput.date,
          isBooked: false,
          meetingId: null,
          location: slotInput.location,
        };
        
        slots.push(slot);
        createdSlots.push(slot);
      }
      
      ctx.io.emit("slots:bulk-created", createdSlots);
      return createdSlots;
    },

    deleteSlot: (_p, { id }, ctx) => {
      requireAdmin(ctx.user);
      
      const idx = slots.findIndex((s) => s.id === id);
      if (idx === -1) return false;
      
      const slot = slots[idx];
      if (slot.isBooked) {
        throw new Error("Cannot delete a booked slot");
      }
      
      slots.splice(idx, 1);
      ctx.io.emit("slot:deleted", { id });
      return true;
    },

    updateSlot: (_p, { id, input }, ctx) => {
      requireAdmin(ctx.user);
      
      const idx = slots.findIndex((s) => s.id === id);
      if (idx === -1) throw new Error("Slot not found");
      
      const slot = slots[idx];
      
      if (input.startTime) slot.startTime = input.startTime;
      if (input.endTime) slot.endTime = input.endTime;
      if (input.date) slot.date = input.date;
      if (input.location !== undefined) slot.location = input.location;
      
      ctx.io.emit("slot:updated", slot);
      return slot;
    },

    createLocation: (_p, { input }, ctx) => {
      requireAdmin(ctx.user);
      
      if (!input.name || input.name.trim() === '') {
        throw new Error("Location name is required");
      }
      
      const location = {
        id: uuidv4(),
        name: input.name.trim(),
        description: input.description || '',
        capacity: input.capacity || null,
        equipment: input.equipment || [],
        createdAt: moment().toISOString(),
      };
      
      locations.push(location);
      ctx.io.emit("location:created", location);
      return location;
    },

    updateLocation: (_p, { id, input }, ctx) => {
      requireAdmin(ctx.user);
      
      const idx = locations.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error("Location not found");
      
      const location = locations[idx];
      
      if (input.name !== undefined) location.name = input.name.trim();
      if (input.description !== undefined) location.description = input.description;
      if (input.capacity !== undefined) location.capacity = input.capacity;
      if (input.equipment !== undefined) location.equipment = input.equipment;
      
      ctx.io.emit("location:updated", location);
      return location;
    },

    deleteLocation: (_p, { id }, ctx) => {
      requireAdmin(ctx.user);
      
      const idx = locations.findIndex((l) => l.id === id);
      if (idx === -1) throw new Error("Location not found");
      
      // Check if any slots exist for this location
      const slotsWithLocation = slots.filter(s => s.location === locations[idx].name);
      if (slotsWithLocation.length > 0) {
        // Delete all slots for this location
        for (const slot of slotsWithLocation) {
          const slotIdx = slots.findIndex(s => s.id === slot.id);
          if (slotIdx !== -1) {
            slots.splice(slotIdx, 1);
            ctx.io.emit("slot:deleted", { id: slot.id });
          }
        }
      }
      
      const location = locations.splice(idx, 1)[0];
      ctx.io.emit("location:deleted", location);
      return location;
    },
  },
};

async function main() {
  const app = express();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: "http://localhost:5173",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket) => {
    // For learning: confirm realtime channel is alive.
    socket.emit("server:hello", { ok: true, at: moment().toISOString() });
  });

  const apollo = new ApolloServer({ typeDefs, resolvers });
  await apollo.start();

  app.use(
    "/graphql",
    cors({ origin: "http://localhost:5173" }),
    express.json(),
    expressMiddleware(apollo, {
      context: async ({ req }) => {
        const user = getUserFromAuthHeader(req.headers.authorization, users);
        return { io, user };
      },
    }),
  );

  app.get("/health", (_req, res) => res.json({ ok: true }));

  const PORT = process.env.PORT || 4000;
  httpServer.listen(PORT, () => {
    // eslint-disable-next-line no-console
    console.log(`Server ready on http://localhost:${PORT}/graphql`);
  });
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error(err);
  process.exit(1);
});

