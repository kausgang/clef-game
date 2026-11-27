# Sight Reading Trainer

- `frontend/` – React (Vite, JSX) quiz app: grand staff, playable piano, streak counter
- `backend/`  – Spring Boot 3 REST API storing every answer in a local SQLite file

## Run
```bash
# terminal 1 – API on :8080 (creates backend/sight-reading.db on first start)
cd backend && mvn spring-boot:run

# terminal 2 – UI on :5173 (proxies /api to :8080)
cd frontend && npm install && npm run dev
```
The app still works if the backend is offline; answers just aren't saved.

## What is stored
One row per key press in table `attempt`: session, mode, clef, `target_note`, `pressed_note`, `correct`, `response_ms`.
For a wrong press in chord/interval mode, `target_note` is the not-yet-pressed target nearest in pitch to what was pressed.

## API
| Method | Path | Purpose |
|---|---|---|
| POST | /api/attempts | record one key press |
| DELETE | /api/attempts | wipe all data |
| GET | /api/stats/summary | totals and overall accuracy |
| GET | /api/stats/notes | per-note accuracy, weakest first |
| GET | /api/stats/confusions | most common wrong-key mix-ups |

## Query the DB yourself
```bash
sqlite3 backend/sight-reading.db "SELECT target_note, COUNT(*) n, SUM(1-correct) wrong FROM attempt GROUP BY 1 ORDER BY wrong DESC"
```
