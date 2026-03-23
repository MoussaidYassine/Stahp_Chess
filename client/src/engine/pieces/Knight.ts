import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';

const KNIGHT_OFFSETS = [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]];

export class Knight extends Piece {
  readonly type = 'knight' as const;

  validMoves(board: Board): Square[] {
    const { row, col } = this.position;
    return KNIGHT_OFFSETS
      .map(([dr, dc]) => ({ row: row + dr, col: col + dc }))
      .filter(sq => {
        if (!board.isInBounds(sq.row, sq.col)) return false;
        const target = board.getSquare(sq.row, sq.col);
        return !target || target.color !== this.color;
      });
  }
}
