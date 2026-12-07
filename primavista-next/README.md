# PrimaVista (Next.js edition)

A sight-reading trainer for piano and guitar. It shows you sheet music you have never seen; you play it on a MIDI keyboard, and a wrong note turns red. This edition is a single Next.js project (the pages and the "backend" are in the same app), so it deploys to Vercel with no separate server.

## What it does
- **Piano** (grand staff) or **guitar** (treble staff with optional tab), switchable any time. Guitar notes are shown as written; play the pitches shown on your keyboard.
- **Show one staff at a time**: right hand, left hand, or both on piano; staff, tab, or both on guitar. Left hand alone gives you a chord on every beat.
- **Adjustable difficulty**: time signature (2/4, 3/4, 4/4), 5 to 10 bars, sharps/flats, piano octave range, a single guitar string.
- **Real music**: five built-in public-domain tunes, plus **MIDI upload** for any piece you have a `.mid` file for (shown in 5 to 10 bar sections). A sheet-music PDF is only a picture and cannot be read directly; convert it to MIDI first (for example Audiveris, then MuseScore, then export MIDI) and check the result.
- **Feedback**: blue = play this now, green = done, red = wrong key.
- **Go back**: click any note, or use Back, Restart bar, or the left/right arrow keys.
- Not included: rhythm/timing scoring, key signatures, saved scores.

## Requirements
- Node.js 20.9 or newer (Next.js 16 requires it)
- Chrome or Edge (Web MIDI), and a MIDI keyboard connected to the computer where the browser runs

## Run it on your computer
```
npm ci
npm run dev
```
Open http://localhost:3000, click **Connect MIDI**, allow access. Use `npm ci` (not `npm install`): it installs exactly the versions in `package-lock.json`.

## Deploy to Vercel
1. Put this folder in a Git repository (GitHub, GitLab or Bitbucket).
2. In Vercel choose **Add New > Project**, import the repository. Vercel detects Next.js; leave the settings as they are (`vercel.json` already tells it to use `npm ci`). No environment variables are needed.
3. Deploy, then open the URL on any computer or Chromebook. It is served over HTTPS, which Web MIDI requires, so MIDI works from any device with no certificate warnings.

## Project layout
```
app/page.jsx, layout.jsx      page shell
app/PrimaVista.jsx            controls, MIDI input, practice logic (client component)
app/Staff.jsx                 draws the score with VexFlow in the browser
app/api/exercise/route.js     GET /api/exercise  (generates an exercise or returns a built-in piece)
app/api/pieces/route.js       GET /api/pieces    (list of built-in pieces)
lib/exercise.js               exercise generator and the built-in pieces
lib/music.js                  note/step model, MIDI file reader
lib/draw.js                   VexFlow drawing
```
`/api/exercise` takes: `instrument` (piano, guitar), `ts` (2/4, 3/4, 4/4), `bars`, `lowOct`, `highOct`, `accidentals` (none, sharps, flats), `string` (0 for all, or 1 to 6), `piece`.

## Adding a built-in piece
Edit `CLASSICS` in `lib/exercise.js`: a title, a time signature, one string per bar of `midi:beats` notes (middle C is 60, a quarter note is 1 beat), and one chord per bar (C, F, G, Am, D, Dm, Em or Bm).

## Keeping installs working
All dependency versions are exact and `package-lock.json` pins everything underneath. Keep a zip of `node_modules` after a good install if you want an install that does not depend on the npm registry.

## Credits
Notation is drawn with [VexFlow](https://www.vexflow.com/). The built-in pieces are in the public domain.
