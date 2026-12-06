CREATE TABLE IF NOT EXISTS hub_events (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL,
  title TEXT NOT NULL,
  lens TEXT NOT NULL,
  time_label TEXT NOT NULL,
  start_iso TEXT NOT NULL,
  location TEXT NOT NULL,
  district TEXT NOT NULL,
  cost_cny INTEGER NOT NULL DEFAULT 0,
  tags_json TEXT NOT NULL,
  summary TEXT NOT NULL,
  spots_left INTEGER NOT NULL DEFAULT 5,
  has_playground INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS registered_agents (
  id TEXT PRIMARY KEY,
  owner_name TEXT NOT NULL,
  agent_name TEXT NOT NULL,
  home_district TEXT NOT NULL,
  interests_json TEXT NOT NULL,
  auto_book_max_cny INTEGER NOT NULL DEFAULT 0,
  webhook_url TEXT,
  last_seen_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS agent_proposals (
  id TEXT PRIMARY KEY,
  agent_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  match_score INTEGER NOT NULL,
  why_match TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_agent',
  autonomy_level TEXT,
  agent_note TEXT,
  human_decision TEXT NOT NULL DEFAULT 'pending',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_proposals_agent_status
  ON agent_proposals (agent_id, status, created_at DESC);
