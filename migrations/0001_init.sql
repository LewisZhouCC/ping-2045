CREATE TABLE IF NOT EXISTS participants (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  appearance TEXT NOT NULL,
  raw_bio TEXT NOT NULL,
  source_url TEXT,
  source_excerpt TEXT,
  fingerprint_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting',
  is_seed INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_participants_status_seed
  ON participants (status, is_seed, created_at DESC);

CREATE TABLE IF NOT EXISTS appointments (
  id TEXT PRIMARY KEY,
  user_a_id TEXT NOT NULL,
  user_b_id TEXT NOT NULL,
  user_a_nickname TEXT NOT NULL,
  user_b_nickname TEXT NOT NULL,
  user_a_appearance TEXT NOT NULL,
  user_b_appearance TEXT NOT NULL,
  user_a_tags_json TEXT NOT NULL,
  user_b_tags_json TEXT NOT NULL,
  dialogue_json TEXT NOT NULL,
  resonance_reason TEXT NOT NULL,
  icebreaker TEXT NOT NULL,
  meeting_time TEXT NOT NULL,
  meeting_spot TEXT NOT NULL,
  secret_code TEXT NOT NULL,
  status_a TEXT NOT NULL DEFAULT 'pending',
  status_b TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_appointments_users
  ON appointments (user_a_id, user_b_id, created_at DESC);
