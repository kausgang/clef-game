package app;

import java.util.*;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class ExerciseController {
    public record Note(int midi, String key, double beats, int string, int fret) {}
    public record Chord(String name, List<Integer> midis, List<String> keys) {}
    public record Bar(List<Note> melody, Chord chord) {}
    public record Exercise(String title, String timeSignature, List<Bar> bars) {}

    static final String[] SHARP = {"c","c#","d","d#","e","f","f#","g","g#","a","a#","b"};
    static final String[] FLAT  = {"c","db","d","eb","e","f","gb","g","ab","a","bb","b"};
    static final Set<Integer> BLACK = Set.of(1, 3, 6, 8, 10);
    static final Random RND = new Random();

    static String key(int midi, boolean flats) {
        return (flats ? FLAT : SHARP)[midi % 12] + "/" + (midi / 12 - 1);
    }

    // Public-domain tunes: one string per bar of "midi:beats" tokens, plus a chord per bar. Add more here.
    static final Map<String, Object[]> CLASSICS = new LinkedHashMap<>();
    static {
        CLASSICS.put("Ode to Joy (Beethoven)", new Object[]{"4/4",
            new String[]{"64:1 64:1 65:1 67:1","67:1 65:1 64:1 62:1","60:1 60:1 62:1 64:1","64:1.5 62:.5 62:2",
                         "64:1 64:1 65:1 67:1","67:1 65:1 64:1 62:1","60:1 60:1 62:1 64:1","62:1.5 60:.5 60:2"},
            new String[]{"C","C","C","G","C","G","C","G"}});
        CLASSICS.put("Twinkle Twinkle (trad.)", new Object[]{"4/4",
            new String[]{"60:1 60:1 67:1 67:1","69:1 69:1 67:2","65:1 65:1 64:1 64:1","62:1 62:1 60:2",
                         "67:1 67:1 65:1 65:1","64:1 64:1 62:2","67:1 67:1 65:1 65:1","64:1 64:1 62:2"},
            new String[]{"C","F","F","G","C","C","C","G"}});
    }
    static final Map<String, int[]> TRIADS = Map.of(
        "C", new int[]{0,4,7}, "F", new int[]{5,9,0}, "G", new int[]{7,11,2}, "Am", new int[]{9,0,4},
        "D", new int[]{2,6,9}, "Dm", new int[]{2,5,9}, "Em", new int[]{4,7,11}, "Bm", new int[]{11,2,6});

    static {
        CLASSICS.put("Mary Had a Little Lamb (trad.)", new Object[]{"4/4",
            new String[]{"64:1 62:1 60:1 62:1","64:1 64:1 64:2","62:1 62:1 62:2","64:1 67:1 67:2",
                         "64:1 62:1 60:1 62:1","64:1 64:1 64:1 64:1","62:1 62:1 64:1 62:1","60:4"},
            new String[]{"C","C","G","C","C","C","G","C"}});
        CLASSICS.put("Frere Jacques (trad.)", new Object[]{"4/4",
            new String[]{"60:1 62:1 64:1 60:1","60:1 62:1 64:1 60:1","64:1 65:1 67:2","64:1 65:1 67:2",
                         "67:.5 69:.5 67:.5 65:.5 64:1 60:1","67:.5 69:.5 67:.5 65:.5 64:1 60:1","60:1 55:1 60:2","60:1 55:1 60:2"},
            new String[]{"C","C","C","C","C","C","G","C"}});
        CLASSICS.put("Au Clair de la Lune (trad.)", new Object[]{"4/4",
            new String[]{"60:1 60:1 60:1 62:1","64:2 62:2","60:1 64:1 62:1 62:1","60:4",
                         "60:1 60:1 60:1 62:1","64:2 62:2","60:1 64:1 62:1 62:1","60:4"},
            new String[]{"C","C","G","C","C","C","G","C"}});
    }

    // Left-hand triad, always inside C3-B3 (midi 48-59) so it sits on the bass staff
    static Chord chord(String name, boolean flats) {
        List<Integer> m = new ArrayList<>();
        for (int pc : TRIADS.get(name)) m.add(48 + pc);
        Collections.sort(m);
        List<String> k = new ArrayList<>();
        for (int x : m) k.add(key(x, flats));
        return new Chord(name, m, k);
    }

    static final int[] OPEN = {64, 59, 55, 50, 45, 40}; // sounding pitch of strings 1..6

    // Tab position for a written pitch (guitar sounds an octave lower): lowest fret on the allowed string(s)
    static int[] pos(int written, int string) {
        int sounding = written - 12, bestS = 0, bestF = -1;
        for (int s = 0; s < 6; s++) {
            if (string != 0 && s + 1 != string) continue;
            int f = sounding - OPEN[s];
            if (f >= 0 && f <= 12 && (bestF < 0 || f < bestF)) { bestS = s + 1; bestF = f; }
        }
        return (bestF < 0 && string != 0) ? pos(written, 0) : new int[]{bestS, bestF};
    }

    static Note note(int midi, boolean flats, double beats, int string) {
        int[] p = pos(midi, string);
        return new Note(midi, key(midi, flats), beats, p[0], p[1]);
    }

    @GetMapping("/pieces")
    public List<String> pieces() { return new ArrayList<>(CLASSICS.keySet()); }

    @GetMapping("/exercise")
    public Exercise exercise(
            @RequestParam(defaultValue = "piano") String instrument,
            @RequestParam(defaultValue = "4/4") String ts,
            @RequestParam(defaultValue = "8") int bars,
            @RequestParam(defaultValue = "4") int lowOct,
            @RequestParam(defaultValue = "5") int highOct,
            @RequestParam(defaultValue = "none") String accidentals,
            @RequestParam(defaultValue = "0") int string,
            @RequestParam(defaultValue = "") String piece) {
        boolean flats = accidentals.equals("flats");
        if (CLASSICS.containsKey(piece)) {
            Object[] p = CLASSICS.get(piece);
            String[] bs = (String[]) p[1], cs = (String[]) p[2];
            List<Bar> out = new ArrayList<>();
            for (int i = 0; i < bs.length; i++) {
                List<Note> notes = new ArrayList<>();
                for (String t : bs[i].split(" ")) {
                    String[] a = t.split(":");
                    int midi = Integer.parseInt(a[0]);
                    notes.add(note(midi, false, Double.parseDouble(a[1]), 0));
                }
                out.add(new Bar(notes, chord(cs[i], false)));
            }
            return new Exercise(piece, (String) p[0], out);
        }
        // Pitch pool. Guitar: chosen string (or all), frets 0-12, written an octave above sounding pitch.
        int[] open = {64, 59, 55, 50, 45, 40};
        TreeSet<Integer> pool = new TreeSet<>();
        if (instrument.equals("guitar")) {
            for (int s = 0; s < 6; s++) if (string == 0 || string == s + 1)
                for (int f = 0; f <= 12; f++) pool.add(open[s] + 12 + f);
        } else {
            int lo = Math.min(lowOct, highOct), hi = Math.max(lowOct, highOct);
            for (int m = (lo + 1) * 12; m < (hi + 2) * 12; m++) pool.add(m);
        }
        if (accidentals.equals("none")) pool.removeIf(m -> BLACK.contains(m % 12));
        List<Integer> notes = new ArrayList<>(pool);
        String[] sp = ts.split("/");
        int beatsPerBar = Integer.parseInt(sp[0]) * 4 / Integer.parseInt(sp[1]);
        String[] names = {"C","F","G","Am"};
        double[] opts = {0.5, 1, 1, 2};
        List<Bar> out = new ArrayList<>();
        int pos = notes.size() / 2;
        for (int b = 0; b < Math.max(1, bars); b++) {
            List<Note> melody = new ArrayList<>();
            double left = beatsPerBar;
            while (left > 0) {
                double d = Math.min(opts[RND.nextInt(opts.length)], left);
                pos = Math.max(0, Math.min(notes.size() - 1, pos + RND.nextInt(5) - 2)); // stepwise-ish walk
                int midi = notes.get(pos);
                melody.add(note(midi, flats, d, instrument.equals("guitar") ? string : 0));
                left -= d;
            }
            out.add(new Bar(melody, chord(names[RND.nextInt(names.length)], flats)));
        }
        return new Exercise("Generated exercise", ts, out);
    }
}
