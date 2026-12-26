import { generate, levels } from './generator'
import { move, type Move } from './rules'
export function fresh(
  level = 0,
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
) {
  return { level, seed, history: [] as Move[], hints: 3 }
}
export type Game = ReturnType<typeof fresh>
export function replay(
  game: Game,
  initial = generate(game.level, game.seed).pos,
) {
  return game.history.reduce((pos, m) => {
    const next = move(pos, m, levels[game.level].n)
    if (next === pos) throw Error('Movimiento inválido')
    return next
  }, initial)
}
export function save(game: Game) {
  try {
    localStorage.setItem('desenreda-v1', JSON.stringify(game))
    return true
  } catch {
    /* private mode */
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
