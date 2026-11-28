# Sight Reading Trainer

A practice app for learning to read music on the piano. A note (or chord, or interval) appears on a grand staff,
you press the matching key on an on-screen 88-key piano (or on a real MIDI keyboard), and a Spring Boot backend
records every answer in a local SQLite file so you can see which notes give you the most trouble.

> **Status when written:** the frontend was built and the question generator was fuzz-tested. The Spring Boot
> backend and the Docker setup were written but not run by the author, so expect to fix small things on first start.

---

## 1. What you can do

### Quiz
| Feature | Details |
|---|---|
| **Question types** | **Single** note, **Multiple** (a 3-note chord, press all keys in any order), **Interval** (2nd up to an octave, press both keys) |
| **Clefs** | Treble, Bass, or Both (each question picks one clef at random) |
| **Sharps & flats** | Optional. Drawn with ♯ / ♭ on the staff; you answer on the black keys. E♯, B♯, C♭, F♭ are never used |
| **Extended range** | *Treble up* and *Bass down* dropdowns widen the questions (see table below) |
| **8va / 15ma / 8vb / 15mb** | Notes that would need more than 3 ledger lines are written one or two octaves off, with the marking, as in real scores. **Play the real pitch** (higher for 8va, lower for 8vb) |
| **Streak counter** | "In a row" counts correct *notes* in a row. A wrong press resets it to 0. "Best" is your best streak this page load |
| **Feedback** | Wrong key: the whole staff turns red and shakes and the pressed key flashes red. Correct: the note head turns green; when the whole question is answered the staff turns green and the next one appears after ~0.7 s |

Range options:

| Setting | Treble clef reaches | Bass clef reaches |
|---|---|---|
| standard | C6 | E2 |
| +1 | C7 | E1 |
| +2 | C8 (top of piano) | A0 (bottom of piano) |

The lowest treble note is always C4 and the highest bass note is always C4.

### Piano
- Full 88 keys (A0–C8), played by click/tap. Every key makes a sound (simple synthesized tone).
- **Note names** checkbox: white keys show name + octave (e.g. C<sub>4</sub>); black keys show both spellings (C♯ / D♭).
  With names off, only the C keys keep a small octave marker so you don't get lost when scrolled.
- Scroll the keyboard or use the **◀ Lower / Higher ▶** buttons (one octave per click).
- Keys outside the current question range are slightly dimmed (they still work, but are always wrong answers).
- **Sound** checkbox: turn off when playing a MIDI keyboard that makes its own sound.

### MIDI keyboard
Plug in a USB/Bluetooth MIDI keyboard and play the answers. Works in Chrome/Edge on `http://localhost` or HTTPS
(not Firefox/Safari). The line under the checkboxes shows the detected device. Middle C = MIDI note 60 = C4.

### Training aids
- **Focus on weak notes** – the main note of each question is picked with higher probability when your stored
  accuracy for that note is low. Needs the backend. See "How it works" for the formula.
- **Progress panel** (below the piano):
  - *Weakest notes* – accuracy, correct/attempts, average time for correct presses
  - *Most common mix-ups* – e.g. "D4 → pressed E4 (5×)"
  - *Recent days* – accuracy, number of key presses and average speed per day
  - **Reset** button – deletes all saved attempts (asks for confirmation)
- **Saved settings** – mode, clef, checkboxes and range are remembered in the browser (`localStorage`, key `sr-settings`).
  Note: `localhost:3000` (Docker) and `localhost:5173` (dev) are different origins, so each has its own settings.

---

## 2. Architecture

```
 Browser  ──►  frontend container (nginx, :3000)  ──/api/*──►  Spring Boot (:8080, on your host)  ──►  SQLite file
              (or Vite dev server, :5173)                       backend/sight-reading.db
```

- The browser app only ever calls `/api/...` on its own origin; nginx (Docker) or Vite (dev) forwards it to the API,
  so no CORS setup is needed.
- If the backend is not running the quiz still works; answers just aren't saved and the progress panel says so.

### Folder layout
```
sight-reading/
├── README.md
├── docker-compose.yml           ui (nginx, prod build) and ui-dev (Vite, hot reload)
├── frontend/
│   ├── Dockerfile               node build stage -> nginx
│   ├── nginx.conf.template      serves the app, proxies /api to ${BACKEND_URL}
│   ├── vite.config.js           dev proxy, target from API_TARGET (default localhost:8080)
│   └── src/
│       ├── App.jsx              quiz logic, settings, MIDI input, stats loading
│       ├── music.js             note maths, question generator, ranges, 8va logic
│       ├── audio.js             Web Audio tone generator
│       ├── api.js               fetch calls to the backend
│       └── components/
│           ├── Staff.jsx        grand staff SVG: notes, ledger lines, accidentals, 8va labels
│           ├── Piano.jsx        88-key scrollable keyboard
│           ├── StatsPanel.jsx   progress panel
│           └── Seg.jsx          segmented button control
└── backend/
    ├── pom.xml                  Spring Boot 3.3.5, Java 17, sqlite-jdbc
    └── src/main/
        ├── resources/           application.properties, schema.sql
        └── java/com/example/sightreading/
            ├── SightReadingApplication.java
            ├── AttemptController.java    REST endpoints
            ├── AttemptRepository.java    JdbcTemplate SQL (inserts + stats queries)
            ├── AttemptRequest.java       validated request body
            └── Stats.java                response records
```

---

## 3. Running it

### Backend (needs JDK 17 and Maven)
```bash
cd backend
mvn spring-boot:run          # http://localhost:8080
```
The database file `sight-reading.db` is created **in the folder you start the app from** (so `backend/`).
The table is created automatically from `schema.sql`. Back it up by copying that one file.

### Frontend in Docker (no Node needed)
```bash
# production build served by nginx  ->  http://localhost:3000
docker compose up --build ui

# hot-reload development            ->  http://localhost:5173
docker compose --profile dev up ui-dev
```
Rebuild after code changes with `docker compose up --build ui`; the dev service picks up edits to `frontend/src` automatically.

### Configuration
| What | Where | Default |
|---|---|---|
| API port | `backend/src/main/resources/application.properties` → `server.port` | 8080 |
| DB file | same file → `spring.datasource.url` | `jdbc:sqlite:sight-reading.db` |
| Where the nginx container sends `/api` | `BACKEND_URL` in `docker-compose.yml` | `http://host.docker.internal:8080` |
| Where the dev container sends `/api` | `API_TARGET` in `docker-compose.yml` | `http://host.docker.internal:8080` |
| UI ports | `ports:` in `docker-compose.yml` | 3000 (prod), 5173 (dev) |

`host.docker.internal` reaches your host from the container on Docker Desktop, and on Linux through the
`host-gateway` entry already set in `docker-compose.yml`.

---

## 4. Data and API

### What is stored
One row per key press in table `attempt`:

| Column | Meaning |
|---|---|
| `created_at` | UTC timestamp (ISO text) |
| `session_id` | random id, new on every page load |
| `mode` | `single`, `multi` or `interval` |
| `clef` | `treble` or `bass` (the clef the question was shown in) |
| `target_note` | the note as **written** on the staff, e.g. `Db4`, `F#5` (the real pitch, not the 8va-shifted drawing) |
| `pressed_note` | the key you pressed, always sharp-spelled, e.g. `C#4` |
| `correct` | 1 or 0 |
| `response_ms` | time from the question appearing (or your previous correct press) to this press |

Details worth knowing:
- In chord/interval mode, a **wrong** press is blamed on the not-yet-pressed target nearest in pitch to the wrong key.
  For single notes this is exact; for chords it is a best guess.
- After a wrong press in chord/interval mode your earlier correct keys are cleared, so you press them again;
  those repeat presses are logged as extra correct rows.
- Accuracy in the stats is **per key press**, not per question. A note you hit on the second try counts as 1 wrong + 1 correct (50%).
- `Db4` and `C#4` are the same key but are tracked as different notes, because reading them is a different skill.

### Endpoints
| Method | Path | Result |
|---|---|---|
| POST | `/api/attempts` | 201. Saves one press (body below). 400 if a field is missing |
| DELETE | `/api/attempts` | 204. Deletes everything |
| GET | `/api/stats/summary` | `{"attempts":120,"correct":96,"accuracy":80.0,"sessions":4}` |
| GET | `/api/stats/notes` | per note, weakest first: `{"note":"D4","attempts":5,"correct":2,"accuracy":40.0,"avgMs":1830}` |
| GET | `/api/stats/confusions` | top 10 wrong-key pairs: `{"target":"D4","pressed":"E4","count":5}` |
| GET | `/api/stats/daily` | last 14 active days (UTC), newest first: `{"day":"2026-11-28","attempts":60,"correct":51,"accuracy":85.0,"avgMs":1500}` |

`avgMs` only averages correct presses and can be `null`.

POST body:
```json
{"sessionId":"abc","mode":"single","clef":"treble","targetNote":"Db4","pressedNote":"D4","correct":false,"responseMs":1420}
```

### Query the database yourself
```bash
sqlite3 backend/sight-reading.db

-- notes with the most mistakes
SELECT target_note, COUNT(*) AS presses, SUM(1-correct) AS wrong
FROM attempt GROUP BY target_note ORDER BY wrong DESC LIMIT 10;

-- accuracy by clef and mode
SELECT clef, mode, ROUND(100.0*SUM(correct)/COUNT(*),1) AS acc FROM attempt GROUP BY clef, mode;

-- are sharps/flats harder than naturals?
SELECT target_note LIKE '%#%' OR target_note LIKE '%b%' AS accidental,
       ROUND(100.0*SUM(correct)/COUNT(*),1) AS acc FROM attempt GROUP BY accidental;
```

---

## 5. How it works (for when you change things)

- **Note representation** (`music.js`): a note is `{d, alt}`. `d = octave*7 + step` (C=0 … B=6), so C4 = 28, A0 = 5, C8 = 56.
  `alt` is -1 / 0 / +1. MIDI number = `12*(octave+1) + semitones + alt`.
- **Staff drawing** (`Staff.jsx`): vertical position comes straight from `d`; ledger lines are added as needed (max 3).
  Treble allows up to d=45; bass down to d=11. Beyond that the whole group is shifted by whole octaves and labelled 8va/15ma/8vb/15mb.
- **Question generator** (`generateQuestion`): picks a clef, then notes inside that clef's range. Chords span at most ~an octave
  with gaps of at least a third so heads don't collide. Seconds in an interval are drawn side by side. Questions whose notes share
  one key (e.g. C♯ and D♭) are re-rolled.
- **Focus on weak notes**: for notes with at least 2 attempts, weight = `1 + 6 × (1 − accuracy/100)` (100% → 1, 50% → 4, 0% → 7);
  unseen notes weight 1; accidental candidates are halved before weighting. Only the main note is weighted; the other notes of a chord/interval are random.
  The weights are refreshed after every completed question.
- **Answer handling** (`App.jsx`): the current question, pressed keys and streak live in refs so quick MIDI chords never read stale state.

---

## 6. Known limitations
- Questions are in no key signature, and there are no rhythms, only notes held "whole-note style".
- "Best" streak is not saved, it resets when the page reloads.
- Daily stats use UTC days, so late-evening practice may land on the next date.
- Very low notes (below ~C2) are quiet or inaudible on laptop speakers because the sound is a simple synthesized tone.
- The Unicode clef symbols need a font with musical symbols (Apple, Windows 11 and most Linux desktops have one).
  If you see empty boxes, install "Noto Music" or ask for SVG-drawn clefs.
- No authentication. The API is meant for local, single-user use.

## 7. Troubleshooting
| Problem | Fix |
|---|---|
| "Backend offline" in the progress panel | Start the backend, then check `curl localhost:8080/api/stats/summary`. In Docker check `BACKEND_URL` |
| 502 from nginx | Container can't reach the host API: confirm the backend listens on 8080 and `extra_hosts` is still in `docker-compose.yml` |
| `database is locked` | Only one backend instance should use the DB file; the connection pool is deliberately size 1 |
| MIDI keyboard not detected | Use Chrome/Edge, open the app via `localhost` or HTTPS, and allow the MIDI permission prompt |
| Settings "disappeared" | You opened a different port or hostname; settings are stored per origin |
| `package-lock.json` owned by root (Linux) | Created by the dev container; `sudo chown $USER frontend/package-lock.json` |

## 8. Ideas for later
Key signatures · speed target (only count answers under ~2 s) · short melodic fragments · rhythm reading ·
per-session history chart · export/import of the SQLite file · SVG-drawn clefs.