import { Board } from './Board';
import { Pawn, Rook, Knight, Bishop, Queen, King } from './pieces';
import type { Color } from './Piece';

type PieceConstructor = new (color: Color, position: { row: number; col: number }) => InstanceType<typeof Rook>;

const BACK_RANK = [Rook, Knight, Bishop, Queen, King, Bishop, Knight, Rook] as PieceConstructor[];

export function initializeBoard(): Board {
  const board = new Board();

  for (let col = 0; col < 8; col++) {
    board.placePiece(new BACK_RANK[col]('black', { row: 0, col }), { row: 0, col });
    board.placePiece(new Pawn('black', { row: 1, col }), { row: 1, col });
    board.placePiece(new Pawn('white', { row: 6, col }), { row: 6, col });
    board.placePiece(new BACK_RANK[col]('white', { row: 7, col }), { row: 7, col });
  }

  return board;
}
