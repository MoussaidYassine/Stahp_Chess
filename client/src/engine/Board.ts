import type { Square } from './Piece';
import { Piece } from './Piece';

export class Board {
  private grid: (Piece | null)[][];
  /** Incremented on each clone() call. Used to cut off runaway recursion from
   *  custom pieces that call board.clone()/isUnderAttack() inside validMoves. */
  _simDepth = 0;

  constructor() {
    this.grid = Array.from({ length: 8 }, () => Array(8).fill(null));
  }

  getSquare(row: number, col: number): Piece | null {
    if (row < 0 || row > 7 || col < 0 || col > 7) return null;
    return this.grid[row][col];
  }

  movePiece(from: Square, to: Square): void {
    const piece = this.grid[from.row][from.col];
    if (!piece) return;
    this.grid[to.row][to.col] = piece;
    this.grid[from.row][from.col] = null;
    piece.position = { ...to };
    piece.hasMoved = true;
  }

  removePiece(square: Square): void {
    this.grid[square.row][square.col] = null;
  }

  placePiece(piece: Piece, square: Square): void {
    this.grid[square.row][square.col] = piece;
    piece.position = { ...square };
  }

  getAllPieces(): Piece[] {
    return this.grid.flat().filter((p): p is Piece => p !== null);
  }

  findKing(color: 'white' | 'black'): Square | null {
    for (const piece of this.getAllPieces()) {
      if (piece.type === 'king' && piece.color === color) return piece.position;
    }
    return null;
  }

  isInBounds(row: number, col: number): boolean {
    return row >= 0 && row <= 7 && col >= 0 && col <= 7;
  }

  isUnderAttack(square: Square, byColor: 'white' | 'black'): boolean {
    // Depth ≥ 2 means we're already inside a nested board simulation spawned by
    // a custom piece's validMoves. Allowing further cloning here causes exponential
    // recursion. Returning false is conservative — worst case the engine slightly
    // over-permits moves inside deep sims, but it never hangs.
    if (this._simDepth >= 2) return false;
    return this.getAllPieces()
      .filter(p => p.color === byColor)
      .some(p => {
        try {
          return p.validMoves(this).some(m => m.row === square.row && m.col === square.col);
        } catch {
          return false;
        }
      });
  }

  isInCheck(color: 'white' | 'black'): boolean {
    const kingPos = this.findKing(color);
    if (!kingPos) return false;
    const enemy = color === 'white' ? 'black' : 'white';
    return this.isUnderAttack(kingPos, enemy);
  }

  hasLegalMoves(color: 'white' | 'black'): boolean {
    return this.getAllPieces()
      .filter(p => p.color === color)
      .some(p => this.getLegalMoves(p).length > 0);
  }

  /** Returns legal moves for a piece — filters out moves that leave own king in check. */
  getLegalMoves(piece: Piece): Square[] {
    const enemy = piece.color === 'white' ? 'black' : 'white';
    let rawMoves: Square[];
    try {
      rawMoves = piece.validMoves(this);
    } catch {
      return [];
    }
    return rawMoves.filter(to => {
      try {
        const sim = this.clone();
        sim.movePiece(piece.position, to);
        const kingPos = sim.findKing(piece.color);
        if (!kingPos) return true;
        return !sim.isUnderAttack(kingPos, enemy);
      } catch {
        return false;
      }
    });
  }

  /** Returns a deep clone of the board for move simulation. */
  clone(): Board {
    const newBoard = new Board();
    newBoard._simDepth = this._simDepth + 1;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = this.grid[r][c];
        if (piece) newBoard.grid[r][c] = piece.clone();
      }
    }
    return newBoard;
  }
}
