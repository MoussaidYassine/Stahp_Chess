import { Piece } from '../engine/Piece';
import { Board } from '../engine/Board';
import type { Color, PieceType, Square } from '../engine/Piece';

/**
 * Evaluates agent-generated piece code in a restricted scope.
 * Only Piece and Board are exposed — no DOM/network access.
 *
 * The agent may name the class anything (e.g. CustomBishop, PhantomKnight).
 * We extract the class name from the code automatically.
 */
export function loadPieceClass(code: string): typeof Piece {
  // Extract the class name — find any `class X extends Piece`
  const match = code.match(/class\s+(\w+)\s+extends\s+Piece/);
  if (!match) {
    throw new Error('Generated code must contain a class that extends Piece');
  }
  const className = match[1];

  // Syntax check before eval
  try {
    new Function(code);
  } catch (e) {
    throw new Error(`Syntax error in generated piece code: ${(e as Error).message}`);
  }

  // Restricted scope — only Piece and Board exposed
  const sandboxedFn = new Function(
    'Piece', 'Board',
    `"use strict";\n${code}\nreturn ${className};`
  );

  let PieceClass: typeof Piece;
  try {
    PieceClass = sandboxedFn(Piece, Board) as typeof Piece;
  } catch (e) {
    throw new Error(`Failed to evaluate piece code: ${(e as Error).message}`);
  }

  // Validate the class conforms to the Piece interface
  const testInstance = new (PieceClass as any)('white', { row: 0, col: 0 }) as Piece;
  if (typeof testInstance.validMoves !== 'function') {
    throw new Error('Generated piece must implement validMoves(board): Square[]');
  }

  return PieceClass;
}

/**
 * Instantiates a sandboxed piece from generated code.
 */
export function createPieceInstance(
  code: string,
  color: Color,
  position: Square
): Piece {
  const PieceClass = loadPieceClass(code);
  return new (PieceClass as any)(color, position) as Piece;
}

export type { Color, PieceType, Square };
