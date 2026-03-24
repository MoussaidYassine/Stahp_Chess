import type { WebSocket } from 'ws';
import type { WSMessage, Color } from 'chess-powers-shared';
import { getLobbyById, setLobbyStatus, getLobbyPassword } from '../db/queries';

interface Player {
  ws: WebSocket;
  name: string;
  color: Color;
}

interface GameSession {
  lobbyId: string;
  customGameId: string;
  players: Player[];
  currentTurn: Color;
}

const sessions = new Map<string, GameSession>();

function send(ws: WebSocket, msg: WSMessage) {
  if (ws.readyState === ws.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function handleConnection(ws: WebSocket) {
  ws.on('message', (data: Buffer) => {
    let msg: WSMessage;
    try {
      msg = JSON.parse(data.toString()) as WSMessage;
    } catch {
      send(ws, { type: 'error', payload: { message: 'Invalid message format' } });
      return;
    }

    if (msg.type === 'join_lobby') {
      handleJoin(ws, msg.payload.lobbyId, msg.payload.playerName, msg.payload.password);
    } else if (msg.type === 'move') {
      handleMove(ws, msg.payload);
    } else if (msg.type === 'chat_message') {
      handleChat(ws, msg.payload);
    }
  });

  ws.on('close', () => handleDisconnect(ws));
}

function handleJoin(ws: WebSocket, lobbyId: string, playerName: string, password?: string) {
  const lobby = getLobbyById(lobbyId);

  if (!lobby) {
    send(ws, { type: 'lobby_closed', payload: { reason: 'Lobby not found' } });
    return;
  }

  if (lobby.status !== 'waiting') {
    send(ws, { type: 'lobby_closed', payload: { reason: 'Lobby is no longer open' } });
    return;
  }

  const now = new Date();
  if (new Date(lobby.expiresAt) < now) {
    setLobbyStatus(lobbyId, 'closed');
    send(ws, { type: 'lobby_closed', payload: { reason: 'Lobby expired' } });
    return;
  }

  if (lobby.isLocked) {
    const stored = getLobbyPassword(lobbyId);
    if (stored !== password) {
      send(ws, { type: 'error', payload: { message: 'Incorrect password' } });
      return;
    }
  }

  let session = sessions.get(lobbyId);

  if (!session) {
    session = {
      lobbyId,
      customGameId: lobby.customGameId,
      players: [],
      currentTurn: 'white',
    };
    sessions.set(lobbyId, session);
  }

  if (session.players.length >= 2) {
    send(ws, { type: 'error', payload: { message: 'Lobby is full' } });
    return;
  }

  const color: Color = session.players.length === 0 ? 'white' : 'black';
  session.players.push({ ws, name: playerName, color });

  if (session.players.length === 2) {
    setLobbyStatus(lobbyId, 'active');
    const pieces = lobby.customGame?.pieces ?? [];
    for (const player of session.players) {
      send(player.ws, {
        type: 'game_start',
        payload: { color: player.color, pieces },
      });
    }
  }
}

function handleMove(ws: WebSocket, payload: { from: { row: number; col: number }; to: { row: number; col: number } }) {
  for (const session of sessions.values()) {
    const mover = session.players.find(p => p.ws === ws);
    if (!mover) continue;

    if (mover.color !== session.currentTurn) {
      send(ws, { type: 'error', payload: { message: 'Not your turn' } });
      return;
    }

    session.currentTurn = session.currentTurn === 'white' ? 'black' : 'white';

    for (const player of session.players) {
      send(player.ws, {
        type: 'move_result',
        payload: { from: payload.from, to: payload.to, currentTurn: session.currentTurn },
      });
    }
    return;
  }

  send(ws, { type: 'error', payload: { message: 'Not in a game' } });
}

function handleChat(ws: WebSocket, payload: { senderName: string; text: string }) {
  const text = payload.text.trim().slice(0, 200);
  if (!text) return;

  for (const session of sessions.values()) {
    const sender = session.players.find(p => p.ws === ws);
    if (!sender) continue;

    const opponent = session.players.find(p => p.ws !== ws);
    if (opponent) {
      send(opponent.ws, {
        type: 'chat_message',
        payload: { senderName: sender.name, text },
      });
    }
    return;
  }
}

function handleDisconnect(ws: WebSocket) {
  for (const [lobbyId, session] of sessions.entries()) {
    const idx = session.players.findIndex(p => p.ws === ws);
    if (idx === -1) continue;

    const opponent = session.players.find(p => p.ws !== ws);

    if (session.players.length >= 2) {
      // Active game disconnect — notify opponent and close lobby
      if (opponent) {
        send(opponent.ws, { type: 'opponent_left', payload: {} });
      }
      setLobbyStatus(lobbyId, 'closed');
    }
    // If < 2 players (still waiting), just drop the in-memory session.
    // Lobby stays 'waiting' in DB so another player can reconnect.

    sessions.delete(lobbyId);
    break;
  }
}
