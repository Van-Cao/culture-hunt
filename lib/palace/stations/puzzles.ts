// Shared rules, not grading keys. Every generated shuffle is reachable from the goal.
export const slidingGoal = [1, 2, 3, 4, 5, 6, 7, 8, 0];
export function slide(board: number[], index: number): number[] | null {
  const empty = board.indexOf(0);
  if (!Number.isInteger(index) || index < 0 || index > 8 || Math.abs(index % 3 - empty % 3) + Math.abs(Math.floor(index / 3) - Math.floor(empty / 3)) !== 1) return null;
  const next = [...board]; [next[empty], next[index]] = [next[index], next[empty]]; return next;
}
export const shufflePath = [5, 4, 1, 0, 3, 6];
export const slidingStart = shufflePath.reduce((board, index) => slide(board, index)!, slidingGoal);
export const slidingDemoMoves = (() => { let board = [...slidingGoal]; const moves: number[] = []; for (const index of shufflePath) { moves.unshift(board.indexOf(0)); board = slide(board, index)!; } return moves; })();
export function validSlidingSolution(moves: string) {
  let board = [...slidingStart];
  for (const char of moves) { const next = slide(board, Number(char)); if (!next) return false; board = next; }
  return board.every((n, i) => n === slidingGoal[i]);
}
export const aircraftStart = [2, 0, 3, 1];
export function validAircraftSolution(moves: string) {
  if (moves.length % 2) return false;
  const board = [...aircraftStart];
  for (let i = 0; i < moves.length; i += 2) { const a = Number(moves[i]), b = Number(moves[i + 1]); [board[a], board[b]] = [board[b], board[a]]; }
  return board.every((n, i) => n === i);
}
