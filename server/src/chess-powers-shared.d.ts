// Ambient module declaration so tsc resolves 'chess-powers-shared' from inside
// server/src (respecting rootDir) without pulling in ../shared/types.ts.
// Keep in sync with shared/types.ts.
declare module 'chess-powers-shared' {
  export type Color = 'white' | 'black';
  export type PieceType = 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king';

  export interface Square {
    row: number;
    col: number;
  }

  export interface CustomPieceDefinition {
    name: string;
    baseType: PieceType;
    code: string;
    summary: string;
    appliesTo: 'both' | 'white' | 'black';
  }

  export interface CustomGame {
    id: string;
    name: string;
    createdBy: string;
    pieces: CustomPieceDefinition[];
    createdAt: string;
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
    customGame?: CustomGame;
    createdBy: string;
    status: 'waiting' | 'active' | 'closed';
    createdAt: string;
    expiresAt: string;
    isLocked: boolean;
    timeControl: TimeControl;
  }

  export type WSMessage =
    | { type: 'join_lobby';    payload: { lobbyId: string; playerName: string; password?: string } }
    | { type: 'game_start';    payload: { color: Color; pieces: CustomPieceDefinition[] } }
    | { type: 'move';          payload: { from: Square; to: Square } }
    | { type: 'move_result';   payload: { from: Square; to: Square; currentTurn: Color } }
    | { type: 'chat_message';  payload: { senderName: string; text: string } }
    | { type: 'game_over';     payload: { winner: Color | 'draw'; reason: string } }
    | { type: 'opponent_left'; payload: Record<string, never> }
    | { type: 'lobby_closed';  payload: { reason: string } }
    | { type: 'error';         payload: { message: string } };
}
