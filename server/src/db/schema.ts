import Database from 'better-sqlite3';
import path from 'path';

const DB_PATH = process.env.DB_PATH ?? path.resolve(__dirname, '../../chess_powers.db');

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
    password       TEXT
  );
`);
