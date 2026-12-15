# Event RSVP

A small event RSVP web app built for a course lab. It uses a standalone
Node.js / Express backend with a durable local JSON file for storage, and the
frontend is served by the same app — no databases, no accounts, no external
services.

## Features

- Create, list, view, edit, and delete events
  (title, description, date/time, location, integer capacity)
- Visitors RSVP "yes" or "no" on an event's detail page using name + email
- Live confirmed count versus capacity, shown as a progress bar
- When an event is full, new "yes" RSVPs are refused with the message
  **"Event full"** ("no" responses are still accepted)
- Field validation with friendly error messages (required fields, valid email)
- RSVPing again with the same email on the same event updates the existing
  response instead of creating a duplicate
- Data survives restarts: everything is stored in `data/db.json`

## Run locally

You need Node.js (18 or newer is fine).

```bash
npm ci
npm start
```

Then open http://localhost:3000 in your browser.

To use a different port:

```bash
PORT=4000 npm start
```

## Project layout

```
server.js        Express app: static file serving + JSON API
public/          Frontend (index.html, styles.css, app.js)
data/db.json     Created automatically; holds all events and RSVPs
```

## API overview

| Method | Path                      | Purpose                          |
| ------ | ------------------------- | -------------------------------- |
| GET    | /api/events               | List events (with RSVP counts)   |
| POST   | /api/events               | Create an event                  |
| GET    | /api/events/:id           | Event detail + its RSVPs         |
| PUT    | /api/events/:id           | Edit an event                    |
| DELETE | /api/events/:id           | Delete an event and its RSVPs    |
| POST   | /api/events/:id/rsvps     | Create/update an RSVP            |

Validation errors return `400` with `{ "errors": { field: message } }`.
A "yes" RSVP on a full event returns `409` with `{ "error": "Event full" }`.

## Verify

```bash
npm test
```

The six integration tests use a temporary database and disposable fictional
RSVPs. See [writeup.md](writeup.md) for the generation prompt and before/after
results. The app is intended for a local lab with test data, not a public
registration service.
