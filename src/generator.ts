import { ring, crosses } from './geometry'
import {
  move,
  lift,
  blockers,
  initialOrder,
  type BoardState,
  type Move,
} from './rules'
export const levels = [
  { name: 'Fácil', ropes: 5, n: 14, min: 5, max: 7, steps: 9 },
  { name: 'Normal', ropes: 8, n: 22, min: 11, max: 15, steps: 17 },
  { name: 'Difícil', ropes: 12, n: 32, min: 24, max: 31, steps: 28 },
  { name: 'Experto', ropes: 18, n: 44, min: 51, max: 64, steps: 46 },
]
export function generate(level: number, seed: number, classic = false) {
  const { n, ropes, min, max, steps } = levels[level]
  const holes = ring(n)
  let state = seed >>> 0
  function pick(size: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * size)
  }
  const goal = Array.from(
    { length: 2 * ropes },
    (_, i) => Math.floor((Math.floor(i / 2) * n) / ropes) + (i % 2),
  )
  for (;;) {
    let board: BoardState = { pos: goal, order: initialOrder(goal) }
    let pos = goal
    const inverse: Move[] = []
    for (let k = 0; k < steps; k++) {
      const free = holes.map((_, i) => i).filter((i) => !pos.includes(i))
      let id: number
      if (classic) {
        id = pick(pos.length)
        if (id === inverse[0]?.[0]) id = (id + 1) % pos.length
      } else {
        const blocked = blockers(board, holes)
        const available = pos
          .map((_, i) => i)
          .filter((i) => !blocked.has(i & ~1))
        const choices = available.filter((i) => i !== inverse[0]?.[0])
        id = choices[pick(choices.length)]
      }
      inverse.unshift([id, pos[id]])
      const step: Move = [id, free[pick(free.length)]]
      if (classic) pos = move(pos, step, n)
      else {
        board = lift(board, step, holes)
        pos = board.pos
      }
    }
    const hits = crosses(pos, holes)
    if (
      hits.length < min ||
      hits.length > max ||
      new Set(pos).size !== 2 * ropes ||
      n <= pos.length
    )
      continue
    if (
      level === 0 &&
      (new Set(hits.flatMap((h) => [h.i, h.j])).size < 5 ||
        goal.some(
          (_, i) =>
            i % 2 === 0 &&
            Math.min(
              Math.abs(pos[i] - pos[i + 1]),
              n - Math.abs(pos[i] - pos[i + 1]),
            ) < 3,
        ))
    )
      continue
    return { pos, goal, holes, inverse, order: board.order }
  }
}
