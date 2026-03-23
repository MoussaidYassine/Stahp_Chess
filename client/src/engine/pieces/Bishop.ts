import { Piece } from '../Piece';
import type { Board } from '../Board';
import type { Square } from '../Piece';
import { slidingMoves } from './Rook';

export class Bishop extends Piece {
  readonly type = 'bishop' as const;

  validMoves(board: Board): Square[] {
    return slidingMoves(board, this, [[1,1],[1,-1],[-1,1],[-1,-1]]);
  }
}
