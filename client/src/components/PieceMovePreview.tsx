import { useMemo } from 'react';
import type { PieceType } from 'chess-powers-shared';
import { Board } from '../engine/Board';
import { loadPieceClass } from '../sandbox/executor';

const PIECE_LETTER: Record<string, string> = {
  pawn: 'P', rook: 'R', knight: 'N', bishop: 'B', queen: 'Q', king: 'K',
};

const CELL = 40; // px per cell

interface Props {
  code: string;
  baseType: PieceType;
  name: string;
}

export default function PieceMovePreview({ code, baseType, name }: Props) {
  const result = useMemo(() => {
    try {
      const PieceClass = loadPieceClass(code);
      const board = new Board();
      const pos = { row: 4, col: 3 }; // d4
      const piece = new (PieceClass as any)('white', { ...pos });
      board.placePiece(piece, pos);
      const moves = piece.validMoves(board) as Array<{ row: number; col: number }>;
      return { piece: pos, moves, error: null };
    } catch (e) {
      return { piece: null, moves: [], error: (e as Error).message };
    }
  }, [code]);

  if (result.error) {
    return (
      <div style={{
        width: CELL * 8,
        height: CELL * 8,
        background: 'var(--surface2)',
        border: '1px solid var(--border)',
        borderRadius: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-muted)',
        fontSize: 12,
        flexShrink: 0,
      }}>
        Preview unavailable
      </div>
    );
  }

  const moveSet = new Set(result.moves.map(m => `${m.row},${m.col}`));

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: `repeat(8, ${CELL}px)`,
      gridTemplateRows: `repeat(8, ${CELL}px)`,
      border: '1px solid var(--border)',
      borderRadius: 6,
      overflow: 'hidden',
      flexShrink: 0,
      width: CELL * 8,
      height: CELL * 8,
    }}
      title={`${name} — valid moves from d4`}
    >
      {Array.from({ length: 8 }, (_, row) =>
        Array.from({ length: 8 }, (_, col) => {
          const isLight = (row + col) % 2 === 0;
          const isPiece = result.piece!.row === row && result.piece!.col === col;
          const isMove = moveSet.has(`${row},${col}`);
          const key = `${row}-${col}`;

          return (
            <div
              key={key}
              style={{
                background: isLight ? 'var(--board-light, #f0d9b5)' : 'var(--board-dark, #b58863)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative',
              }}
            >
              {isPiece && (
                <img
                  src={`https://lichess1.org/assets/piece/cburnett/w${PIECE_LETTER[baseType] ?? 'P'}.svg`}
                  alt={baseType}
                  draggable={false}
                  style={{
                    width: '80%', height: '80%',
                    userSelect: 'none', pointerEvents: 'none',
                    filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.6))',
                  }}
                />
              )}
              {isMove && !isPiece && (
                <div style={{
                  width: CELL * 0.32,
                  height: CELL * 0.32,
                  borderRadius: '50%',
                  background: 'rgba(0,0,0,0.38)',
                  pointerEvents: 'none',
                }} />
              )}
            </div>
          );
        })
      )}
    </div>
  );
}
