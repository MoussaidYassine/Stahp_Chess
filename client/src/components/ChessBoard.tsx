import type { Color, Square } from 'chess-powers-shared';

export type CellSnapshot = { type: string; color: Color; isCustom?: boolean } | null;

const CELL = 88; // px per square
const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const LIGHT = '#f0d9b5';
const DARK  = '#b58863';

// Lichess CBurnett piece set (MIT licensed, hosted on lichess1.org CDN)
const PIECE_LETTER: Record<string, string> = {
  pawn: 'P', rook: 'R', knight: 'N', bishop: 'B', queen: 'Q', king: 'K',
};

function pieceUrl(color: Color, type: string): string {
  const c = color === 'white' ? 'w' : 'b';
  const t = PIECE_LETTER[type] ?? 'P'; // fallback to pawn shape if type unknown
  return `https://lichess1.org/assets/piece/cburnett/${c}${t}.svg`;
}

interface Props {
  snapshot:      CellSnapshot[][];
  validMoves:    Square[];
  selected:      Square | null;
  myColor:       Color;
  isMyTurn:      boolean;
  onSquareClick: (sq: Square) => void;
  cellSize?:     number;
}

export default function ChessBoard({ snapshot, validMoves, selected, myColor, isMyTurn, onSquareClick, cellSize = CELL }: Props) {
  const flipped = myColor === 'black';
  // White: row 0 (black back rank) at top, row 7 (white back rank) at bottom
  // Black: row 7 (white back rank) at top, row 0 (black back rank) at bottom
  const rows = flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];
  const cols = flipped ? [7,6,5,4,3,2,1,0] : [0,1,2,3,4,5,6,7];

  return (
    <div style={{
      display: 'inline-block',
      border: '4px solid var(--surface)',
      borderRadius: 4,
      boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
    }}>
      {rows.map(r => (
        <div key={r} style={{ display: 'flex' }}>
          {/* Rank label */}
          <div style={{
            width: 20,
            display: 'flex', alignItems: 'flex-start', justifyContent: 'flex-end',
            paddingTop: 4, paddingRight: 3,
            fontSize: 11, fontWeight: 700,
            color: (r + cols[0]) % 2 === 0 ? DARK : LIGHT,
            userSelect: 'none',
            background: (r + cols[0]) % 2 === 0 ? LIGHT : DARK,
          }}>
            {8 - r}
          </div>

          {cols.map(c => {
            const isLight     = (r + c) % 2 === 0;
            const isSelected  = selected?.row === r && selected?.col === c;
            const isValidMove = validMoves.some(m => m.row === r && m.col === c);
            const cell        = snapshot[r]?.[c];

            let bg = isLight ? LIGHT : DARK;
            if (isSelected) bg = '#f6f669';

            return (
              <div
                key={c}
                onClick={() => onSquareClick({ row: r, col: c })}
                style={{
                  width: cellSize, height: cellSize,
                  background: bg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: isMyTurn ? 'pointer' : 'default',
                  userSelect: 'none',
                  position: 'relative',
                }}
              >
                {/* File label in bottom row */}
                {r === (flipped ? 0 : 7) && (
                  <span style={{
                    position: 'absolute', bottom: 3, right: 4,
                    fontSize: 11, fontWeight: 700,
                    color: isLight ? DARK : LIGHT,
                    lineHeight: 1, userSelect: 'none',
                  }}>
                    {FILES[c]}
                  </span>
                )}

                {/* Valid move — dot hint */}
                {isValidMove && !cell && (
                  <div style={{
                    width: cellSize * 0.28, height: cellSize * 0.28, borderRadius: '50%',
                    background: 'rgba(0,0,0,0.22)',
                    position: 'absolute', pointerEvents: 'none',
                  }} />
                )}

                {/* Valid move — capture ring */}
                {isValidMove && cell && (
                  <div style={{
                    position: 'absolute', inset: 0,
                    borderRadius: '50%',
                    boxShadow: 'inset 0 0 0 5px rgba(192,57,43,0.85)',
                    pointerEvents: 'none',
                  }} />
                )}

                {/* Piece */}
                {cell && (
                  <>
                    <img
                      src={pieceUrl(cell.color, cell.type)}
                      alt={`${cell.color} ${cell.type}`}
                      draggable={false}
                      style={{
                        width: '88%', height: '88%',
                        userSelect: 'none', pointerEvents: 'none',
                        position: 'relative', zIndex: 1,
                        filter: cell.isCustom
                          ? 'drop-shadow(0 0 6px rgba(160, 80, 255, 1)) drop-shadow(0 0 12px rgba(160, 80, 255, 0.6))'
                          : 'drop-shadow(1px 2px 3px rgba(0,0,0,0.5))',
                      }}
                    />
                    {/* Custom piece badge */}
                    {cell.isCustom && (
                      <div style={{
                        position: 'absolute', top: 4, left: 4,
                        width: 9, height: 9, borderRadius: '50%',
                        background: '#a050ff',
                        boxShadow: '0 0 5px rgba(160, 80, 255, 0.9)',
                        zIndex: 2,
                        pointerEvents: 'none',
                      }} />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
