import type { CustomPieceDefinition } from 'chess-powers-shared';
import type { CellSnapshot } from '../components/ChessBoard';
import { Board } from './Board';
import { Piece } from './Piece';
import { loadPieceClass } from '../sandbox/executor';

export function applyCustomPieces(board: Board, defs: CustomPieceDefinition[]): string[] {
  const errors: string[] = [];
  for (const def of defs) {
    const targets = board.getAllPieces().filter(
      p => p.type === def.baseType && (def.appliesTo === 'both' || p.color === def.appliesTo)
    );
    let PieceClass: typeof Piece | null = null;
    try {
      PieceClass = loadPieceClass(def.code);
    } catch (e) {
      errors.push(`"${def.name}": ${(e as Error).message}`);
      continue;
    }
    for (const piece of targets) {
      try {
        const custom = new (PieceClass as any)(piece.color, { ...piece.position }) as Piece;
        // Force-set core properties — agent-generated constructors often call super()
        // with no arguments, leaving color and position undefined on the instance.
        custom.color = piece.color;
        custom.position = { ...piece.position };
        custom.hasMoved = piece.hasMoved;
        // Mark as custom for rendering; store baseType as fallback in case type getter is missing
        (custom as any).__isCustom = true;
        (custom as any).__baseType = def.baseType;
        board.placePiece(custom, piece.position);
      } catch (e) {
        errors.push(`"${def.name}" instance error: ${(e as Error).message}`);
      }
    }
  }
  return errors;
}

export function boardToSnapshot(board: Board): CellSnapshot[][] {
  return Array.from({ length: 8 }, (_, r) =>
    Array.from({ length: 8 }, (_, c) => {
      const p = board.getSquare(r, c);
      if (!p) return null;
      try {
        // Use __baseType as fallback if the custom piece's type getter is broken/missing
        const type = ((p as any).__baseType ?? p.type) as string;
        const isCustom = !!(p as any).__isCustom;
        if (!type) console.warn(`[snapshot] piece at ${r},${c} has no type`, p);
        if (!p.color) console.warn(`[snapshot] piece at ${r},${c} has no color`, p);
        return { type, color: p.color, isCustom };
      } catch(e) {
        console.error(`[snapshot] crash reading piece at ${r},${c}:`, e, p);
        return null;
      }
    })
  );
}
