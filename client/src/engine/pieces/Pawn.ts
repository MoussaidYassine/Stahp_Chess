import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';

export class Pawn extends Piece {
  readonly type = 'pawn' as const;

  validMoves(board: Board): Square[] {
    const moves: Square[] = [];
    const dir = this.color === 'white' ? -1 : 1; // white moves up (row decreases)
    const { row, col } = this.position;

    // Single step forward
    if (!board.getSquare(row + dir, col)) {
      moves.push({ row: row + dir, col });

      // Double step from starting rank
      const startRank = this.color === 'white' ? 6 : 1;
      if (row === startRank && !board.getSquare(row + 2 * dir, col)) {
        moves.push({ row: row + 2 * dir, col });
      }
    }

    // Diagonal captures
    for (const dc of [-1, 1]) {
      const target = board.getSquare(row + dir, col + dc);
      if (target && target.color !== this.color) {
        moves.push({ row: row + dir, col: col + dc });
      }
    }

    return moves;
  }
}
