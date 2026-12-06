CREATE TABLE IF NOT EXISTS world_users (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  cat_config_json TEXT NOT NULL DEFAULT '{}',
  github_username TEXT,
  source_url TEXT,
  repos_json TEXT NOT NULL DEFAULT '[]',
  raw_bio TEXT NOT NULL DEFAULT '',
  fingerprint_json TEXT NOT NULL,
  home_district TEXT NOT NULL DEFAULT '漕河泾',
  auto_book_max_cny INTEGER NOT NULL DEFAULT 0,
  is_seed INTEGER NOT NULL DEFAULT 0,
  last_seen_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS world_events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  lens TEXT NOT NULL,
  venue_type TEXT NOT NULL,
  time_label TEXT NOT NULL,
  start_iso TEXT NOT NULL,
  location TEXT NOT NULL,
  district TEXT NOT NULL,
  cost_cny INTEGER NOT NULL DEFAULT 0,
  spots_left INTEGER NOT NULL DEFAULT 6,
  cover_url TEXT NOT NULL,
  summary TEXT NOT NULL,
  tags_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS world_attendances (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  state TEXT NOT NULL,
  autonomy_level TEXT,
  match_score INTEGER NOT NULL DEFAULT 85,
  why_match TEXT NOT NULL DEFAULT '',
  agent_note TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  UNIQUE(event_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_world_attendances_event_state
  ON world_attendances (event_id, state);

CREATE INDEX IF NOT EXISTS idx_world_attendances_user_state
  ON world_attendances (user_id, state);

CREATE TABLE IF NOT EXISTS world_encounters (
  id TEXT PRIMARY KEY,
  event_id TEXT NOT NULL,
  user_a_id TEXT NOT NULL,
  user_b_id TEXT NOT NULL,
  dialogue_json TEXT NOT NULL,
  resonance_reason TEXT NOT NULL,
  icebreaker TEXT NOT NULL,
  meeting_time TEXT NOT NULL,
  meeting_spot TEXT NOT NULL,
  secret_code TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_world_encounters_event
  ON world_encounters (event_id, created_at DESC);
