export type Color = 'white' | 'black';
export type PieceType = 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king';

export interface Square {
  row: number; // 0–7, 0 = rank 8 (black back rank)
  col: number; // 0–7, 0 = file a
}

export interface CustomPieceDefinition {
  name: string;
  baseType: PieceType;
  code: string;        // JS class body — extends the base Piece class
  summary: string;     // plain-English description of effects
  appliesTo: 'both' | 'white' | 'black';
}

export interface CustomGame {
  id: string;
  name: string;
  createdBy: string;
  pieces: CustomPieceDefinition[];
  createdAt: string; // ISO date string
}

export type TimeControlCategory = 'bullet' | 'blitz' | 'rapid' | 'classical';

export interface TimeControl {
  category: TimeControlCategory;
  initialMinutes: number;
  incrementSeconds: number;
}

export interface Lobby {
  id: string;
  customGameId: string;
  customGame?: CustomGame;   // joined on read
  createdBy: string;
  status: 'waiting' | 'active' | 'closed';
  createdAt: string;         // ISO date string
  expiresAt: string;         // createdAt + 10 min ISO string
  isLocked: boolean;
  timeControl: TimeControl;
}

// WebSocket message protocol — includes chat_message
export type WSMessage =
  | { type: 'join_lobby';    payload: { lobbyId: string; playerName: string; password?: string } }
  | { type: 'game_start';    payload: { color: Color; pieces: CustomPieceDefinition[] } }
  | { type: 'move';          payload: { from: Square; to: Square } }
  | { type: 'move_result';   payload: { from: Square; to: Square; currentTurn: Color } }
  | { type: 'game_over';     payload: { winner: Color | 'draw'; reason: string } }
  | { type: 'opponent_left'; payload: Record<string, never> }
  | { type: 'lobby_closed';  payload: { reason: string } }
  | { type: 'error';         payload: { message: string } }
  | { type: 'chat_message';  payload: { senderName: string; text: string } };
