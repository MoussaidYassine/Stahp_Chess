# Chess Powers

## Concept
Real-time multiplayer chess variant platform. Players create custom lobbies by
describing piece rules to an AI agent in natural language. The agent generates
JavaScript class overrides for each piece and a human-readable summary. Lobbies
are saved and reusable — other players can browse them, read piece summaries,
and join.

## Tech Stack
- **Frontend**: React + TypeScript (Vite)
- **Backend**: Node.js + Express + WebSockets (ws)
- **AI**: OpenAI API (gpt-4o) — freeform agent for lobby creation & code generation
- **Database**: SQLite (better-sqlite3) — lobby + piece persistence
- **Code execution**: Client-side sandboxed eval (restricted Function constructor)

## Architecture

### Flow
1. User opens /create → talks to AI agent in freeform chat
2. Agent generates piece JS class code + human-readable effect summaries
3. Lobby (piece definitions + summaries) saved to DB
4. Other players browse /lobbies, click a lobby to read piece summaries, join
5. On game start, server sends piece definitions to both clients via WebSocket
6. Piece logic evaluates client-side; server syncs game state only

### Piece Interface (the agent must conform to this)
```ts
abstract class Piece {
  color: 'white' | 'black'
  position: Square        // { row: number, col: number }
  hasMoved: boolean

  abstract validMoves(board: Board): Square[]
  onCapture(target: Piece, board: Board): void {}
  onSpecialMove(board: Board): void {}
  onTurnStart(board: Board): void {}
}
```

Board API exposed to piece code:
- `getSquare(row, col): Piece | null`
- `movePiece(from: Square, to: Square): void`
- `removePiece(square: Square): void`
- `placePiece(piece: Piece, square: Square): void`

### Data Models
```ts
interface Lobby {
  id: string
  name: string
  createdBy: string
  isOpen: boolean
  pieces: CustomPieceDefinition[]
  createdAt: Date
}

interface CustomPieceDefinition {
  name: string
  baseType: 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king'
  code: string        // generated JS — overrides Piece methods
  summary: string     // agent-generated plain English description
  appliesTo: 'both' | 'white' | 'black'
}
```

### Agent Behavior
- Freeform: user describes anything, no guided prompts
- Agent may ask clarifying questions if description is ambiguous
- Agent outputs structured JSON: `{ lobbyName, pieces: CustomPieceDefinition[] }`
- Code is syntax-checked and API-validated client-side before saving
- Agent system prompt includes the full Piece interface so generated code conforms

### Client-Side Sandbox
Generated piece code runs in the browser via a restricted Function constructor.
Only the Board API and piece state are in scope — no access to window, document,
or network APIs.

## Pages
| Route          | Description                                        |
|----------------|----------------------------------------------------|
| /              | Lobby browser — list of open/saved lobbies         |
| /lobbies/:id   | Lobby detail — piece summaries + join button       |
| /create        | AI agent chat to create and save a lobby           |
| /game/:lobbyId | Active game board                                  |

## File Structure
```
chess-powers/
├── client/
│   └── src/
│       ├── engine/       # Piece base class, Board, game logic
│       ├── agent/        # Claude API client, prompt templates
│       ├── sandbox/      # Sandboxed piece code execution
│       ├── components/   # UI components (Board, LobbyCard, Chat...)
│       ├── pages/        # Route-level components
│       └── types/        # Shared TS types
├── server/
│   └── src/
│       ├── ws/           # WebSocket session management
│       ├── routes/       # Express REST routes (lobbies CRUD)
│       ├── db/           # SQLite schema + query helpers
│       └── index.ts
└── shared/               # Types shared between client and server
```

## Key Conventions
- Piece logic is always client-side; server never executes user-generated code
- The Piece interface is the contract between the agent and the game engine —
  never change it without updating the agent system prompt
- Lobbies persist after games end and can be reused
- Both players receive the same piece definitions via WebSocket on game start
- Keep engine/, agent/, and sandbox/ decoupled from UI components
