import { db } from './schema';
import type { CustomGame, Lobby, CustomPieceDefinition, TimeControl } from 'chess-powers-shared';
import { DEFAULT_TIME_CONTROL } from '../timeControls';

// ── Row types ────────────────────────────────────────────────────────────────

interface CustomGameRow {
  id: string;
  name: string;
  created_by: string;
  pieces_json: string;
  created_at: string;
}

interface LobbyRow {
  id: string;
  custom_game_id: string;
  created_by: string;
  status: string;
  created_at: string;
  expires_at: string;
  password: string | null;
  time_category: TimeControl['category'];
  initial_minutes: number;
  increment_seconds: number;
  // joined fields (may be undefined)
  cg_id?: string;
  cg_name?: string;
  cg_created_by?: string;
  cg_pieces_json?: string;
  cg_created_at?: string;
}

// ── Converters ───────────────────────────────────────────────────────────────

function rowToCustomGame(row: CustomGameRow): CustomGame {
  return {
    id: row.id,
    name: row.name,
    createdBy: row.created_by,
    pieces: JSON.parse(row.pieces_json) as CustomPieceDefinition[],
    createdAt: row.created_at,
  };
}

function rowToLobby(row: LobbyRow): Lobby {
  const lobby: Lobby = {
    id: row.id,
    customGameId: row.custom_game_id,
    createdBy: row.created_by,
    status: row.status as Lobby['status'],
    createdAt: row.created_at,
    expiresAt: row.expires_at,
    isLocked: row.password !== null,
    timeControl: {
      category: row.time_category ?? DEFAULT_TIME_CONTROL.category,
      initialMinutes: row.initial_minutes ?? DEFAULT_TIME_CONTROL.initialMinutes,
      incrementSeconds: row.increment_seconds ?? DEFAULT_TIME_CONTROL.incrementSeconds,
    },
  };

  if (row.cg_id) {
    lobby.customGame = {
      id: row.cg_id,
      name: row.cg_name!,
      createdBy: row.cg_created_by!,
      pieces: JSON.parse(row.cg_pieces_json ?? '[]') as CustomPieceDefinition[],
      createdAt: row.cg_created_at!,
    };
  }

  return lobby;
}

// ── Custom Game queries ───────────────────────────────────────────────────────

export function getAllCustomGames(limit: number, offset: number): { items: CustomGame[]; total: number } {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM custom_games').get() as { count: number };
  const rows = db.prepare(
    'SELECT * FROM custom_games ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset) as CustomGameRow[];
  return { items: rows.map(rowToCustomGame), total: count };
}

export function getCustomGameById(id: string): CustomGame | null {
  const row = db.prepare(
    'SELECT * FROM custom_games WHERE id = ?'
  ).get(id) as CustomGameRow | undefined;
  return row ? rowToCustomGame(row) : null;
}

export function createCustomGame(params: {
  id: string;
  name: string;
  createdBy: string;
  pieces: CustomPieceDefinition[];
}): CustomGame {
  const now = new Date().toISOString();
  db.prepare(`
    INSERT INTO custom_games (id, name, created_by, pieces_json, created_at)
    VALUES (?, ?, ?, ?, ?)
  `).run(params.id, params.name, params.createdBy, JSON.stringify(params.pieces), now);
  return getCustomGameById(params.id)!;
}

// ── Lobby queries ─────────────────────────────────────────────────────────────

const LOBBY_JOIN_SQL = `
  SELECT
    l.id, l.custom_game_id, l.created_by, l.status, l.created_at, l.expires_at, l.password,
    l.time_category, l.initial_minutes, l.increment_seconds,
    cg.id          AS cg_id,
    cg.name        AS cg_name,
    cg.created_by  AS cg_created_by,
    cg.pieces_json AS cg_pieces_json,
    cg.created_at  AS cg_created_at
  FROM lobbies l
  LEFT JOIN custom_games cg ON cg.id = l.custom_game_id
`;

export function getAllOpenLobbies(limit: number, offset: number): { items: Lobby[]; total: number } {
  const now = new Date().toISOString();
  const { count } = db.prepare(
    `SELECT COUNT(*) as count FROM lobbies WHERE status = 'waiting' AND expires_at > ?`
  ).get(now) as { count: number };
  const rows = db.prepare(
    `${LOBBY_JOIN_SQL} WHERE l.status = 'waiting' AND l.expires_at > ? ORDER BY l.created_at DESC LIMIT ? OFFSET ?`
  ).all(now, limit, offset) as LobbyRow[];
  return { items: rows.map(rowToLobby), total: count };
}

export function getLobbyById(id: string): Lobby | null {
  const row = db.prepare(
    `${LOBBY_JOIN_SQL} WHERE l.id = ?`
  ).get(id) as LobbyRow | undefined;
  return row ? rowToLobby(row) : null;
}

export function createLobby(params: {
  id: string;
  customGameId: string;
  createdBy: string;
  password?: string;
  timeControl: TimeControl;
}): Lobby {
  const now = new Date();
  const createdAt = now.toISOString();
  const expiresAt = new Date(now.getTime() + 10 * 60 * 1000).toISOString();
  const password = params.password ?? null;

  db.prepare(`
    INSERT INTO lobbies (
      id, custom_game_id, created_by, status, created_at, expires_at, password,
      time_category, initial_minutes, increment_seconds
    )
    VALUES (?, ?, ?, 'waiting', ?, ?, ?, ?, ?, ?)
  `).run(
    params.id,
    params.customGameId,
    params.createdBy,
    createdAt,
    expiresAt,
    password,
    params.timeControl.category,
    params.timeControl.initialMinutes,
    params.timeControl.incrementSeconds,
  );

  return getLobbyById(params.id)!;
}

export function getLobbyPassword(id: string): string | null {
  const row = db.prepare('SELECT password FROM lobbies WHERE id = ?').get(id) as { password: string | null } | undefined;
  return row?.password ?? null;
}

export function setLobbyStatus(id: string, status: Lobby['status']): void {
  db.prepare('UPDATE lobbies SET status = ? WHERE id = ?').run(status, id);
}

export function closeExpiredLobbies(): void {
  const now = new Date().toISOString();
  db.prepare(
    `UPDATE lobbies SET status = 'closed' WHERE status = 'waiting' AND expires_at < ?`
  ).run(now);
}
