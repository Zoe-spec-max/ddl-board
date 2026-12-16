CREATE TABLE boards (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  edit_code_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE ddls (
  id TEXT PRIMARY KEY NOT NULL,
  board_id TEXT NOT NULL REFERENCES boards(id),
  course TEXT NOT NULL,
  content TEXT NOT NULL,
  due_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX idx_ddls_board_due ON ddls(board_id, due_at);
