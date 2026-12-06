package com.example.sightreading;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "http://localhost:5173")
public class AttemptController {
    private final AttemptRepository repo;

    public AttemptController(AttemptRepository repo) {
        this.repo = repo;
    }

    @PostMapping("/attempts")
    @ResponseStatus(HttpStatus.CREATED)
    public void record(@Valid @RequestBody AttemptRequest request) {
        repo.save(request);
    }

    @DeleteMapping("/attempts")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void reset() {
        repo.deleteAll();
    }

    @GetMapping("/stats/summary")
    public Stats.Summary summary() {
        return repo.summary();
    }

    @GetMapping("/stats/notes")
    public List<Stats.NoteStat> notes() {
        return repo.noteStats();
    }

    @GetMapping("/stats/confusions")
    public List<Stats.Confusion> confusions() {
        return repo.confusions();
    }

    @GetMapping("/stats/daily")
    public List<Stats.Daily> daily() {
        return repo.daily();
    }
}
