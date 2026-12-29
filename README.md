# Notes API

Stores notes in an SQLite file and serves them over HTTP. The page that uses it is
[feature-flow-notes-web](https://github.com/ai-feature-flow/feature-flow-notes-web), which can start both.

Needs Node 22.18 or later.

```sh
npm ci
npm start                 # http://127.0.0.1:3001, notes in data/notes.db
npm start -- --samples    # adds a few notes if there are none
npm test
npm run typecheck
```

`PORT` sets another port. `NOTES_DB` sets another file, or `:memory:` to keep nothing.

## Requests

A note is `{ "id": 1, "text": "Buy milk", "done": false, "created_at": "2026-01-01T09:00:00.000Z" }`.

| Request | Body | Answer |
|---|---|---|
| `GET /notes` | | Every note, newest first |
| `POST /notes` | `{ "text": "…" }` | 201 and the new note. 400 when the text is blank |
| `PUT /notes/{id}` | `{ "text": "…" }` | The changed note. 400 when the text is blank, 404 when there is no such note |
| `PUT /notes/{id}/done` | `{ "done": true }` | The changed note. 404 when there is no such note |
| `GET /health` | | `{ "ok": true }` |

An error answers `{ "error": "<reason>" }`.

## Code

| File | Holds |
|---|---|
| `src/store.ts` | The notes and their table |
| `src/app.ts` | The requests |
| `src/main.ts` | Starting the server |
