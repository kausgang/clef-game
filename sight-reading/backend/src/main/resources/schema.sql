CREATE TABLE IF NOT EXISTS attempt (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   TEXT    NOT NULL,
  session_id   TEXT    NOT NULL,
  mode         TEXT    NOT NULL,
  clef         TEXT    NOT NULL,
  target_note  TEXT    NOT NULL,
  pressed_note TEXT    NOT NULL,
  correct      INTEGER NOT NULL,
  response_ms  INTEGER
);
CREATE INDEX IF NOT EXISTS idx_attempt_target ON attempt(target_note);
