CREATE TABLE IF NOT EXISTS schema_meta (
  version INTEGER PRIMARY KEY
);

CREATE TABLE IF NOT EXISTS player_profile (
  id              INTEGER PRIMARY KEY CHECK (id = 1),
  lives           INTEGER NOT NULL DEFAULT 5,
  coins           INTEGER NOT NULL DEFAULT 1480,
  stars           INTEGER NOT NULL DEFAULT 6,
  chapter_stars   INTEGER NOT NULL DEFAULT 6,
  chapter_goal    INTEGER NOT NULL DEFAULT 12,
  active_crew     TEXT    NOT NULL DEFAULT 'soraia',
  daily_gift_date TEXT,
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS boosters (
  kind   TEXT    PRIMARY KEY,
  amount INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS cove_tasks (
  task_id      TEXT PRIMARY KEY,
  completed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS level_progress (
  level_id    INTEGER PRIMARY KEY,
  best_score  INTEGER NOT NULL DEFAULT 0,
  best_stars  INTEGER NOT NULL DEFAULT 0,
  completed   INTEGER NOT NULL DEFAULT 0,
  play_count  INTEGER NOT NULL DEFAULT 0,
  last_played TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
