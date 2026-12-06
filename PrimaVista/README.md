# PrimaVista

**A sight-reading trainer for piano and guitar.** PrimaVista (from the Italian *a prima vista*, "at first sight") shows you a short piece of sheet music you have never seen, and you play it on a MIDI keyboard. If you hit a wrong note, the music turns red. It is built for practising the skill of reading notation quickly, not for memorising pieces.

## Who is this for?

Anyone learning to read music who owns a MIDI keyboard (any USB or Bluetooth MIDI piano or controller). You do **not** need a guitar. If you are learning guitar notation, you read the guitar staff and tab on screen and play the pitches on the keyboard.

## What it does

### Two kinds of staff, switchable at any time
- **Piano**: a grand staff. The treble staff carries the melody (right hand) and the bass staff carries a chord (left hand).
- **Guitar**: a treble staff, optionally with tablature underneath. Guitar notation is written one octave above the sound; PrimaVista shows it as written, so you play the pitches shown on the page.

### Practise one staff at a time (the "Show" menu)
- Piano: **Both hands**, **Right hand (treble)**, or **Left hand (bass)**. With only the bass staff shown, the chord is broken into one note per beat so there is enough to read.
- Guitar: **Staff + tab**, **Staff only**, or **Tab only**. The tab shows string and fret for every note. With "All strings" it uses the lowest fret on whichever string fits.

### Adjustable difficulty
| Setting | Options |
|---|---|
| Time signature | 2/4, 3/4, 4/4 |
| Length | 5 to 10 bars |
| Accidentals | None, sharps, or flats |
| Piano range | Lowest and highest octave (1 to 7; middle C is C4) |
| Guitar string | All strings, or just one of the 6 (frets 0 to 12) |
| Source | Generated exercise, or a real piece |

### Real music and generated music
- **Generated**: a fresh random melody every time, built from the range and accidentals you chose, with a chord symbol above each bar.
- **Real pieces** (public domain): *Ode to Joy* (Beethoven) and *Twinkle Twinkle*. More can be added (see "Adding pieces" below).

### Feedback
- **Blue**: the note (or chord) you should play now.
- **Green**: notes you have already played correctly.
- **Red**: you pressed a wrong key. It stays red until you press the right one.
- The status line shows your MIDI device, the last key you pressed, your mistake count, and your progress ("step 3 of 21").

### What it does *not* do (yet)
- It checks **which notes** you play, not **when**. There is no metronome and rhythm is not scored.
- Generated exercises are in C major (accidentals are added as extra notes, with no key signatures).
- No sound is made by the app: your keyboard makes the sound.
- Scores are not saved between sessions.
- Only two real pieces are included.

## How it is built

A small client-server app:
- **Backend** (`backend/`): Java 17 + Spring Boot. It generates exercises and serves the real pieces on port **8080**.
- **Frontend** (`frontend/`): React, built with Vite, drawing the music with the VexFlow library. It runs on port **5173** and forwards requests starting with `/api` to the backend.

## What you need installed

- **Java 17 or newer** and **Maven 3.6 or newer** (for the backend)
- **Node.js 18 or newer** (for the frontend). Version 22 was tested. *Or* use **Docker** instead of Node (see below).
- **Google Chrome or Microsoft Edge**. These support the browser's Web MIDI feature. Safari does not.
- A **MIDI keyboard** connected to the computer *before* you open the page.

## How to run it

Open two terminals.

**1. Start the backend**
```
cd backend
mvn spring-boot:run
```
Wait for the line saying the app has started on port 8080. Leave it running.

**2. Start the frontend** (choose one way)

*Without Docker:*
```
cd frontend
npm ci
npm run dev
```
Use `npm ci`, not `npm install`. It installs exactly the versions in `package-lock.json`, so the install works the same way months from now.

*With Docker* (from the project's top folder):
```
docker compose up --build
```
The backend still runs on your own machine (step 1); only the frontend is in Docker.

**3. Open** http://localhost:5173 in Chrome or Edge.

**4. Click "Connect MIDI"** and allow the permission prompt. The status line should show your keyboard's name. Press a key and you will see "last key" update.

## How to practise

1. Pick your instrument and settings. Changing the instrument loads a new exercise automatically; for other settings, click **New exercise**. Changing "Show" restarts the current exercise.
2. Read the highlighted (blue) note and play it. On piano with both hands, play the melody note and the chord together on the first note of each bar.
3. Fix red notes by pressing the right key, then carry on to the end.

Tip: start with one hand, a narrow octave range, and no accidentals. Widen it as it gets easy.

## Using it from another computer (for example a Chromebook)

Run PrimaVista on one computer and open it from another on the same Wi-Fi or network.

1. On the computer running the app, start the frontend with `npm run dev:lan` (instead of `npm run dev`). With Docker, add `HTTPS: "1"` under `environment:` for the frontend in `docker-compose.yml`.
2. Find that computer's address on your network (for example `192.168.1.20`) and make sure its firewall allows port 5173.
3. On the other computer, open `https://192.168.1.20:5173` (note the **https**). The browser warns that the certificate is not trusted, because it is self-signed. Choose Advanced, then Proceed. This is safe on your own network.
4. Plug the MIDI keyboard into the computer where the **browser** is running (the Chromebook), not the one running the app. Click "Connect MIDI".

Why https? Browsers only allow Web MIDI on secure pages (`https://` or `localhost`). Over plain `http://192.168...` the app shows "Web MIDI unsupported".

## Adding pieces

Open `backend/src/main/java/app/ExerciseController.java` and add an entry to the `CLASSICS` map: a title, a time signature, one string per bar of `midi:beats` notes (middle C is 60; a quarter note is 1 beat), and one chord per bar (`C`, `F`, `G` or `Am`). Restart the backend. The piece appears in the "Source" menu.

## For developers

The backend has two endpoints:
- `GET /api/pieces` lists the real pieces.
- `GET /api/exercise` returns an exercise. Parameters: `instrument` (piano or guitar), `ts` (such as `4/4`), `bars`, `lowOct`, `highOct`, `accidentals` (none, sharps or flats), `string` (0 for all, or 1 to 6), `piece`.

```
backend/   Spring Boot service (pom.xml, ExerciseController.java)
frontend/  React + Vite (src/App.jsx = controls and MIDI, src/Staff.jsx = notation drawing)
docker-compose.yml
```
To point the frontend at a backend somewhere else, set the `API_TARGET` environment variable (default `http://localhost:8080`).

## Troubleshooting

- **"Web MIDI unsupported"**: use Chrome or Edge.
- **"no MIDI device found"**: connect the keyboard, then click Connect MIDI again, and close other apps that may be using it.
- **Page loads but no music appears**: the backend is not running. Check the first terminal.
- **Docker cannot reach the backend (Linux)**: the compose file maps `host.docker.internal` for this; make sure you used the provided `docker-compose.yml`.

## Credits

Music notation is drawn with [VexFlow](https://www.vexflow.com/). The included pieces are in the public domain.
