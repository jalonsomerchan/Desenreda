import { generate, levels } from './generator'
import { move, lift, type BoardState, type Move } from './rules'
export type Game = {
  level: number
  seed: number
  history: Move[]
  hints: number
  rulesVersion?: 2
}
export function fresh(
  level = 0,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
): Game {
  return { level, seed, history: [], hints: 3, rulesVersion: 2 }
}
export function replayState(
  game: Game,
  puzzle = generate(game.level, game.seed, game.rulesVersion !== 2),
) {
  let board: BoardState = { pos: puzzle.pos, order: puzzle.order }
  const solution = [...puzzle.inverse]
  for (const step of game.history) {
    const next =
      game.rulesVersion === 2
        ? lift(board, step, puzzle.holes)
        : { ...board, pos: move(board.pos, step, levels[game.level].n) }
    if (next.pos === board.pos) throw Error('Movimiento inválido')
    // A legal lift is reversible: restoring its endpoint leaves every
    // other pair of crossing ropes untouched, and this rope was free
    // before being moved. Keep a certified route even after arbitrary play.
    if (solution[0]?.[0] === step[0] && solution[0]?.[1] === step[1])
      solution.shift()
    else solution.unshift([step[0], board.pos[step[0]]])
    board = next
  }
  return { ...board, solution }
}
export function replay(game: Game) {
  return replayState(game).pos
}
export function save(game: Game) {
  try {
    localStorage.setItem('desenreda-v1', JSON.stringify(game))
    return true
  } catch {
    return false
  }
}
export function load() {
  try {
    const game: Game = JSON.parse(localStorage.getItem('desenreda-v1')!)
    if (
      Number.isInteger(game.level) &&
      levels[game.level] &&
      Number.isInteger(game.seed) &&
      (game.rulesVersion === undefined || game.rulesVersion === 2) &&
      [0, 1, 2, 3].includes(game.hints)
    ) {
      replay(game)
      return game
    }
  } catch {
    /* damaged or unavailable storage */
  }
  return null
}
