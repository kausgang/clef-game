package com.example.sightreading;

import java.time.Instant;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

@Repository
public class AttemptRepository {
    private final JdbcTemplate jdbc;

    public AttemptRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public void save(AttemptRequest r) {
        jdbc.update("""
                INSERT INTO attempt(created_at, session_id, mode, clef, target_note, pressed_note, correct, response_ms)
                VALUES (?,?,?,?,?,?,?,?)""",
                Instant.now().toString(), r.sessionId(), r.mode(), r.clef(),
                r.targetNote(), r.pressedNote(), r.correct() ? 1 : 0, r.responseMs());
    }

    public void deleteAll() {
        jdbc.update("DELETE FROM attempt");
    }

    public Stats.Summary summary() {
        return jdbc.queryForObject("""
                SELECT COUNT(*), COALESCE(SUM(correct),0), COUNT(DISTINCT session_id) FROM attempt""",
                (rs, i) -> {
                    int n = rs.getInt(1), ok = rs.getInt(2);
                    return new Stats.Summary(n, ok, n == 0 ? 0 : Math.round(1000.0 * ok / n) / 10.0, rs.getInt(3));
                });
    }

    /** Weakest notes first. avg_ms only counts correct presses. */
    public List<Stats.NoteStat> noteStats() {
        return jdbc.query("""
                SELECT target_note AS note,
                       COUNT(*) AS attempts,
                       SUM(correct) AS correct,
                       ROUND(100.0 * SUM(correct) / COUNT(*), 1) AS accuracy,
                       ROUND(AVG(CASE WHEN correct = 1 THEN response_ms END)) AS avg_ms
                FROM attempt
                GROUP BY target_note
                ORDER BY accuracy ASC, attempts DESC""",
                (rs, i) -> {
                    int avg = rs.getInt("avg_ms");
                    Integer avgMs = rs.wasNull() ? null : avg;
                    return new Stats.NoteStat(rs.getString("note"), rs.getInt("attempts"),
                            rs.getInt("correct"), rs.getDouble("accuracy"), avgMs);
                });
    }

    public List<Stats.Confusion> confusions() {
        return jdbc.query("""
                SELECT target_note, pressed_note, COUNT(*) AS n
                FROM attempt WHERE correct = 0
                GROUP BY target_note, pressed_note
                ORDER BY n DESC LIMIT 10""",
                (rs, i) -> new Stats.Confusion(rs.getString(1), rs.getString(2), rs.getInt(3)));
    }

    /** Most recent 14 days with activity, newest first (days are UTC). */
    public List<Stats.Daily> daily() {
        return jdbc.query("""
                SELECT substr(created_at, 1, 10) AS day,
                       COUNT(*) AS attempts,
                       SUM(correct) AS correct,
                       ROUND(100.0 * SUM(correct) / COUNT(*), 1) AS accuracy,
                       ROUND(AVG(CASE WHEN correct = 1 THEN response_ms END)) AS avg_ms
                FROM attempt
                GROUP BY day
                ORDER BY day DESC
                LIMIT 14""",
                (rs, i) -> {
                    int avg = rs.getInt("avg_ms");
                    Integer avgMs = rs.wasNull() ? null : avg;
                    return new Stats.Daily(rs.getString("day"), rs.getInt("attempts"), rs.getInt("correct"),
                            rs.getDouble("accuracy"), avgMs);
                });
    }
}
