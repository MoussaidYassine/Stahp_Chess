import type { Color, PieceType, Square } from 'chess-powers-shared';
import type { Board } from './Board';

export type { Color, PieceType, Square };

export abstract class Piece {
  color: Color;
  position: Square;
  hasMoved: boolean = false;
  abstract readonly type: PieceType;

  constructor(color: Color, position: Square) {
    this.color = color;
    this.position = position;
  }

  /**
   * Returns all squares this piece can legally move to.
   * Must not return moves that leave own king in check.
   */
  abstract validMoves(board: Board): Square[];

  /** Called when this piece captures another piece. May mutate board. */
  onCapture(_target: Piece, _board: Board): void {}

  /** Called when a special move is triggered (e.g. en passant equivalent). */
  onSpecialMove(_board: Board): void {}

  /** Called at the start of this piece's owner's turn. May mutate board. */
  onTurnStart(_board: Board): void {}

  clone(): Piece {
    const ClonedClass = Object.getPrototypeOf(this).constructor;
    const cloned = new ClonedClass(this.color, { ...this.position }) as Piece;
    // Force-set core properties in case the subclass constructor doesn't forward
    // args to super() (common in agent-generated piece code like `constructor() { super(); }`)
    cloned.color = this.color;
    cloned.position = { ...this.position };
    cloned.hasMoved = this.hasMoved;
    return cloned;
  }
}
