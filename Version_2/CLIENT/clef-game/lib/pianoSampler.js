// lib/pianoSampler.js

import * as Tone from "tone";

export const sampler = new Tone.Sampler({
  urls: {
    C4: "C4.mp3",
    D4: "D4.mp3",
    E4: "E4.mp3",
    F4: "F4.mp3",
    G4: "G4.mp3",
    A4: "A4.mp3",
    B4: "B4.mp3",
  },
  baseUrl: "/MP3/",
}).toDestination();