const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "db.json");

function loadDb() {
  try {
    const raw = fs.readFileSync(DATA_FILE, "utf8");
    const db = JSON.parse(raw);
    return { events: db.events || [], rsvps: db.rsvps || [] };
  } catch {
    return { events: [], rsvps: [] };
  }
}

function saveDb(db) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

const db = loadDb();

function seedOnFirstRun() {
  // An existing but empty database is a valid user state.
  if (fs.existsSync(DATA_FILE)) return;
  const now = new Date();
  const inTwoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);
  const inOneMonth = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  db.events.push({
    id: crypto.randomUUID(),
    title: "Intro to Web Development",
    description:
      "A hands-on lab session covering HTML, CSS, and JavaScript basics. Bring your laptop.",
    dateTime: inTwoWeeks.toISOString().slice(0, 16),
    location: "Lab 204, Computer Science Building",
    capacity: 20,
    createdAt: now.toISOString(),
  });
  db.events.push({
    id: crypto.randomUUID(),
    title: "Databases Workshop",
    description:
      "Introduction to relational databases and SQL queries. No prior experience needed.",
    dateTime: inOneMonth.toISOString().slice(0, 16),
    location: "Room 101, Main Hall",
    capacity: 15,
    createdAt: now.toISOString(),
  });
  saveDb(db);
}
seedOnFirstRun();

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function fieldErrors(rules) {
  const errors = {};
  for (const [field, check] of Object.entries(rules)) {
    const message = check();
    if (message) errors[field] = message;
  }
  return Object.keys(errors).length ? errors : null;
}

function requireText(value, label) {
  if (typeof value !== "string" || value.trim() === "") {
    return `${label} is required.`;
  }
  return null;
}

function validateEvent(body) {
  return fieldErrors({
    title: () => requireText(body.title, "Title"),
    description: () => requireText(body.description, "Description"),
    dateTime: () => {
      if (typeof body.dateTime !== "string" || body.dateTime === "") {
        return "Date and time is required.";
      }
      if (Number.isNaN(new Date(body.dateTime).getTime())) {
        return "Date and time is not a valid date.";
      }
      return null;
    },
    location: () => requireText(body.location, "Location"),
    capacity: () => {
      const n = Number(body.capacity);
      if (body.capacity === "" || body.capacity === null || body.capacity === undefined) {
        return "Capacity is required.";
      }
      if (!Number.isInteger(n) || n < 1) {
        return "Capacity must be a whole number of at least 1.";
      }
      return null;
    },
  });
}

function confirmedCount(eventId) {
  return db.rsvps.filter((r) => r.eventId === eventId && r.status === "yes").length;
}

function eventToJson(event) {
  return { ...event, confirmedCount: confirmedCount(event.id) };
}

app.get("/api/events", (req, res) => {
  const events = [...db.events]
    .sort((a, b) => a.dateTime.localeCompare(b.dateTime))
    .map(eventToJson);
  res.json({ events });
});

app.post("/api/events", (req, res) => {
  const errors = validateEvent(req.body || {});
  if (errors) return res.status(400).json({ errors });
  const event = {
    id: crypto.randomUUID(),
    title: req.body.title.trim(),
    description: req.body.description.trim(),
    dateTime: req.body.dateTime,
    location: req.body.location.trim(),
    capacity: Number(req.body.capacity),
    createdAt: new Date().toISOString(),
  };
  db.events.push(event);
  saveDb(db);
  res.status(201).json({ event: eventToJson(event) });
});

function findEvent(id) {
  return db.events.find((e) => e.id === id);
}

app.get("/api/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found." });
  const rsvps = db.rsvps
    .filter((r) => r.eventId === event.id)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  res.json({ event: eventToJson(event), rsvps });
});

app.put("/api/events/:id", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found." });
  const errors = validateEvent(req.body || {});
  if (errors) return res.status(400).json({ errors });
  if (Number(req.body.capacity) < confirmedCount(event.id)) {
    return res.status(400).json({
      errors: { capacity: "Capacity cannot be lower than the number of confirmed attendees." },
    });
  }
  event.title = req.body.title.trim();
  event.description = req.body.description.trim();
  event.dateTime = req.body.dateTime;
  event.location = req.body.location.trim();
  event.capacity = Number(req.body.capacity);
  saveDb(db);
  res.json({ event: eventToJson(event) });
});

app.delete("/api/events/:id", (req, res) => {
  const index = db.events.findIndex((e) => e.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "Event not found." });
  const eventId = db.events[index].id;
  db.events.splice(index, 1);
  db.rsvps = db.rsvps.filter((r) => r.eventId !== eventId);
  saveDb(db);
  res.json({ ok: true });
});

app.post("/api/events/:id/rsvps", (req, res) => {
  const event = findEvent(req.params.id);
  if (!event) return res.status(404).json({ error: "Event not found." });

  const body = req.body || {};
  const errors = fieldErrors({
    name: () => requireText(body.name, "Name"),
    email: () => {
      const required = requireText(body.email, "Email");
      if (required) return required;
      if (!EMAIL_RE.test(body.email.trim())) {
        return "Please enter a valid email address.";
      }
      return null;
    },
    status: () =>
      body.status === "yes" || body.status === "no"
        ? null
        : "Please choose Yes or No.",
  });
  if (errors) return res.status(400).json({ errors });

  const email = body.email.trim().toLowerCase();
  const existing = db.rsvps.find(
    (r) => r.eventId === event.id && r.email === email
  );

  if (body.status === "yes" && confirmedCount(event.id) >= event.capacity) {
    const isAlreadyConfirmed = existing && existing.status === "yes";
    if (!isAlreadyConfirmed) {
      return res.status(409).json({ error: "Event full" });
    }
  }

  if (existing) {
    existing.name = body.name.trim();
    existing.status = body.status;
    existing.createdAt = new Date().toISOString();
    saveDb(db);
    return res.json({ rsvp: existing, event: eventToJson(event) });
  }

  const rsvp = {
    id: crypto.randomUUID(),
    eventId: event.id,
    name: body.name.trim(),
    email,
    status: body.status,
    createdAt: new Date().toISOString(),
  };
  db.rsvps.push(rsvp);
  saveDb(db);
  res.status(201).json({ rsvp, event: eventToJson(event) });
});

app.delete("/api/rsvps/:id", (req, res) => {
  const index = db.rsvps.findIndex((r) => r.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: "RSVP not found." });
  db.rsvps.splice(index, 1);
  saveDb(db);
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid request body." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong. Please try again." });
});

app.listen(PORT, () => {
  console.log(`Event RSVP app running at http://localhost:${PORT}`);
});
