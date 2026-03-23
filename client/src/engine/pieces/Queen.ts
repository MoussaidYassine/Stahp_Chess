import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';
import { slidingMoves } from './Rook';

export class Queen extends Piece {
  readonly type = 'queen' as const;

  validMoves(board: Board): Square[] {
    return slidingMoves(board, this, [
      [0,1],[0,-1],[1,0],[-1,0],
      [1,1],[1,-1],[-1,1],[-1,-1],
    ]);
  }
}
