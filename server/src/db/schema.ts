import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH ?? path.resolve(process.cwd(), 'chess_powers.db');

export const db = new Database(DB_PATH);

db.exec(`
  CREATE TABLE IF NOT EXISTS custom_games (
    id          TEXT PRIMARY KEY,
    name        TEXT NOT NULL,
    created_by  TEXT NOT NULL,
    pieces_json TEXT NOT NULL DEFAULT '[]',
    created_at  TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS lobbies (
    id             TEXT PRIMARY KEY,
    custom_game_id TEXT NOT NULL REFERENCES custom_games(id),
    created_by     TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'waiting',
    created_at     TEXT NOT NULL,
    expires_at     TEXT NOT NULL,
    password       TEXT,
    time_category  TEXT NOT NULL DEFAULT 'blitz',
    initial_minutes INTEGER NOT NULL DEFAULT 3,
    increment_seconds INTEGER NOT NULL DEFAULT 0
  );
`);

type TableInfoRow = {
  name: string;
};

function ensureLobbyColumn(columnName: string, alterSql: string): void {
  const columns = db.prepare('PRAGMA table_info(lobbies)').all() as TableInfoRow[];
  const hasColumn = columns.some((column) => column.name === columnName);
  if (!hasColumn) {
    db.exec(alterSql);
  }
}

// Backfill older DBs that already had lobbies without time-control columns.
ensureLobbyColumn('time_category', "ALTER TABLE lobbies ADD COLUMN time_category TEXT NOT NULL DEFAULT 'blitz'");
ensureLobbyColumn('initial_minutes', 'ALTER TABLE lobbies ADD COLUMN initial_minutes INTEGER NOT NULL DEFAULT 3');
ensureLobbyColumn('increment_seconds', 'ALTER TABLE lobbies ADD COLUMN increment_seconds INTEGER NOT NULL DEFAULT 0');
