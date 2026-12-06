# NoteFlash

**A flashcard-style trainer for learning to recognise notes on the piano.** NoteFlash shows you notes on the treble and bass clefs; you press the matching key on an on-screen piano. It is a quick daily drill for learning where every note lives on the staff and on the keyboard.

<!-- NOTE FOR THE AUTHOR: this README was written from the feature list you described, not from the code. Check each item marked [verify] against the app before sharing. -->

## Who is this for?

Beginners learning to read music, and anyone who wants fast practice linking a written note to a piano key. No instrument or MIDI keyboard is needed; everything works with the mouse.

## What it does

- **Two clefs**: treble and bass, with a piano keyboard underneath.
- **Playable keyboard**: each key makes a sound when you click it.
- **Note names on the keys**: small labels show each key's name (shown as subscripts). A toggle hides them once you are ready to test yourself.
- **Three kinds of question**:
  - a **single note**
  - **several notes** at once
  - an **interval** (two notes a certain distance apart)

  Press the matching key or keys.
- **Instant feedback**: a wrong answer changes the clef's colour.
- **Streak counter**: counts how many notes you have got right in a row.
- **Sharps and flats** [verify], and a **piano and staff that extend very high or very low** [verify], for harder practice.
- **Saved scores** [verify]: results are stored by a small backend (SQLite database, a file that stays on your computer), so that you can later analyse which notes give you the most trouble.

## How it is built

- **Frontend**: React (JSX components), served from a Docker container so you do not need Node.js installed. [verify port: 5173?]
- **Backend**: Java Spring Boot, run directly on your computer, storing scores in a local SQLite file. [verify port: 8080?]

## What you need installed

- **Java 17 or newer** and **Maven** (backend)
- **Docker** (frontend), or Node.js if you prefer to run it without Docker
- A modern browser such as Chrome, Edge or Firefox

## How to run it

Open two terminals in the project folder. [verify folder names and commands below]

**1. Backend**
```
cd backend
mvn spring-boot:run
```

**2. Frontend**
```
docker compose up --build
```

**3. Open** the address printed by the frontend (usually http://localhost:5173).

## How to practise

1. Choose what to be quizzed on (single notes, several notes, or intervals).
2. Look at the note on the staff and click the matching piano key.
3. Right answers extend your streak. A wrong answer turns the clef a different colour; try again.
4. Turn the key labels off when you no longer need the help.

Tip: start with single notes on one clef with labels on, then add the other clef, intervals, and finally switch the labels off.

## Where your data lives

Scores are saved in a single SQLite database file on your own machine. Nothing is sent over the internet. Delete the file to reset your history.

## Known limits

[verify] Add anything that is not built yet here, so the next reader knows what to expect.
