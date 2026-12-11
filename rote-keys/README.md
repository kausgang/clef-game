# Rote Keys

A practice tool for learning piano pieces by rote, one hand and a few bars at a time, without needing to sight-read.

Load a MIDI file and Rote Keys shows one line of staff with the **name of every note** written under it, and a **piano keyboard** below that lights up the keys to press. Step through the notes with the arrow keys, listen to them, and play along.

## Why it helps

Sight-reading is slow when you are starting out, and learning a whole piece with both hands at once is overwhelming. Rote Keys cuts the problem down:

- **One hand at a time.** Right hand, left hand or both. The right hand is blue and the left is orange, on the staff and on the piano.
- **A few bars at a time.** Pick bars 1 to 2, learn them, then move on to the next set with one click.
- **Names and keys together.** You see the notation, the letter name (C#4) and the key on the keyboard, so you learn to connect all three over time.
- **Go back and forth.** Step forward and backward through the notes as often as you need, and hear each one as you move.
- **Test yourself.** Hide the note names and play from the staff or from memory, then bring them back when you are stuck.
- **Play along.** Plug in a MIDI keyboard or click the on-screen piano. In "wait" mode the app only moves on when you play the right notes. Wrong notes show red.

A good routine: right hand, bars 1 to 2, slow tempo until it is easy. Then left hand. Then both together. Then the next two bars.

## Controls

| Key | Action |
| --- | --- |
| Left / Right arrow | Step through the notes (each one plays) |
| Space | Replay the current notes |
| Home / End | Jump to the first or last note |
| P | Listen to the selected bars (tempo slider and loop available) |
| N | Show or hide note names |
| W | Wait for my notes |

You can also click any column on the staff to jump to it.

## Using your own music

Load a `.mid` or `.midi` file. If it has two tracks, the higher one is treated as the right hand. Otherwise, or if you choose it, hands are split at middle C.

PDF scores are not supported, because reading notes from an image needs optical music recognition. Convert the PDF to MIDI first, for example with MuseScore or Audiveris, and load that.

Connecting a MIDI keyboard works in Chrome and Edge. Press **Connect MIDI keyboard** if it is not picked up automatically.

## Run it locally

```
npm ci
npm run dev
```

Needs Node 20.19 or newer.

## Deploy to Vercel

Push this folder to a Git repository, then import it at vercel.com. The Vite settings are detected automatically, so nothing needs configuring.

## Keeping it secure

The only runtime dependencies are React and a MIDI file parser. Vite is a build tool and is not shipped to visitors. `npm audit` reports no vulnerabilities at the time of writing, and `.github/dependabot.yml` opens weekly update pull requests on GitHub so fixes arrive without you having to watch for them. Run `npm audit` now and then, and merge those pull requests.

## Limits

Notes are spaced evenly rather than by exact rhythm, and there are no beams or rests. Long notes have hollow heads and short notes have stems. The sound is a simple synthesized tone.
