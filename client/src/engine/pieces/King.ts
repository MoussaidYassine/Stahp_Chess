import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';

const KING_OFFSETS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];

export class King extends Piece {
  readonly type = 'king' as const;

  validMoves(board: Board): Square[] {
    const { row, col } = this.position;
    const enemy = this.color === 'white' ? 'black' : 'white';

    return KING_OFFSETS
      .map(([dr, dc]) => ({ row: row + dr, col: col + dc }))
      .filter(sq => {
        if (!board.isInBounds(sq.row, sq.col)) return false;
        const target = board.getSquare(sq.row, sq.col);
        if (target && target.color === this.color) return false;
        // Simulate move and check if king would be in check
        const sim = board.clone();
        sim.movePiece(this.position, sq);
        return !sim.isUnderAttack(sq, enemy);
      });
  }
}
