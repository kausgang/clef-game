# Sight Reading Trainer

- `frontend/` – React (Vite, JSX): grand staff, 88-key piano, streak counter, progress panel
- `backend/`  – Spring Boot 3 REST API storing every key press in a local SQLite file
- `docker-compose.yml` – runs the frontend in Docker, so Node is not needed on your machine

## Run
```bash
# 1) API on :8080 – creates backend/sight-reading.db on first start (needs JDK 17 + Maven)
cd backend && mvn spring-boot:run

# 2a) UI, production build (nginx)  ->  http://localhost:3000
docker compose up --build ui

# 2b) UI, hot-reload dev server     ->  http://localhost:5173   (edit frontend/src, browser refreshes)
docker compose --profile dev up ui-dev
```
The container reaches your host API through `host.docker.internal` (works on Docker Desktop and, via
`host-gateway`, on Linux). Change it with `BACKEND_URL` in `docker-compose.yml` if your API lives elsewhere.
The quiz still works with the backend offline; answers just aren't saved.
(Linux note: `ui-dev` writes `package-lock.json` into `frontend/` as root.)

## Features
- Single notes, 3-note chords, intervals (2nd–octave); treble, bass or both
- **Sharps & flats** – drawn with accidentals on the staff; answer on the black keys (no E♯/B♯/C♭/F♭)
- **Range** – "Treble up" and "Bass down" extend questions as far as C8 / A0. Notes needing more than 3 ledger
  lines are written with 8va / 15ma / 8vb / 15mb. The piano is the full 88 keys; scroll it or use ◀ ▶.
  Keys outside the current question range are slightly dimmed.
- **MIDI keyboard** – plug one in (Chrome/Edge) and play the answers; untick "Sound" if it makes its own sound
- **Focus on weak notes** – picks the main note with higher probability when your stored accuracy for it is low
- Progress panel: weakest notes, common mix-ups, last 7 days

## API
| Method | Path | Purpose |
|---|---|---|
| POST | /api/attempts | record one key press |
| DELETE | /api/attempts | wipe all data |
| GET | /api/stats/summary | totals and overall accuracy |
| GET | /api/stats/notes | per-note accuracy (as spelled, e.g. `Db4`), weakest first |
| GET | /api/stats/confusions | most common wrong-key mix-ups |
| GET | /api/stats/daily | accuracy / speed per day (UTC), newest first |

## Data notes
One row per key press in `attempt`. `target_note` is the note as written on the staff (`Db4`); `pressed_note` is
always sharp-spelled (`C#4`). In chord/interval mode a wrong press is blamed on the not-yet-pressed target nearest in pitch.
```bash
sqlite3 backend/sight-reading.db "SELECT target_note, COUNT(*) n, SUM(1-correct) wrong FROM attempt GROUP BY 1 ORDER BY wrong DESC"
```
