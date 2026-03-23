import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';

export class Rook extends Piece {
  readonly type = 'rook' as const;

  validMoves(board: Board): Square[] {
    return slidingMoves(board, this, [[0,1],[0,-1],[1,0],[-1,0]]);
  }
}

export function slidingMoves(board: Board, piece: Piece, directions: number[][]): Square[] {
  const moves: Square[] = [];
  for (const [dr, dc] of directions) {
    let r = piece.position.row + dr;
    let c = piece.position.col + dc;
    while (board.isInBounds(r, c)) {
      const target = board.getSquare(r, c);
      if (target) {
        if (target.color !== piece.color) moves.push({ row: r, col: c });
        break;
      }
      moves.push({ row: r, col: c });
      r += dr;
      c += dc;
    }
  }
  return moves;
}
