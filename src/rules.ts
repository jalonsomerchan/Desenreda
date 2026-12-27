import { crosses, type Point } from './geometry'

export type Move = [number, number] // endpoint, destination
export function move(pos: number[], [id, to]: Move, n: number) {
  if (
    !Number.isInteger(id) ||
    pos[id] === undefined ||
    !Number.isInteger(to) ||
    to < 0 ||
    to >= n ||
    pos.includes(to)
  )
    return pos
  return pos.with(id, to)
}
// Each direct placement fixes one end. Break occupied cycles with a spare hole.
export function route(pos: number[], goal: number[], n: number) {
  const steps: Move[] = []
  while (true) {
    const wrong = pos.map((_, i) => i).filter((i) => pos[i] !== goal[i])
    if (!wrong.length) return steps
    const ready = wrong.find((i) => !pos.includes(goal[i]))
    let free = 0
    while (pos.includes(free)) free++
    const step: Move =
      ready === undefined ? [wrong[0], free] : [ready, goal[ready]]
    const next = move(pos, step, n)
    if (next === pos || steps.length > 2 * pos.length)
      throw Error('Objetivo inválido')
    steps.push(step)
    pos = next
  }
}

// Direct placements commute. Prefer the one with the fewest visible crossings.
export function hint(
  pos: number[],
  goal: number[],
  n: number,
  score: (p: number[]) => number,
) {
  const path = route(pos, goal, n)
  const candidates = path.filter(
    ([id, to]) => goal[id] === to && !pos.includes(to),
  )
  return (
    candidates.sort(
      (a, b) => score(move(pos, a, n)) - score(move(pos, b, n)),
    )[0] ?? path[0]
  )
}

// Layer order is bottom to top. A moved rope stays above every rope
// it crosses; lifting a rope with anything above it is not legal.
export type BoardState = { pos: number[]; order: number[] }
export const initialOrder = (pos: number[]) =>
  pos.map((_, i) => i).filter((i) => i % 2 === 0)

export function blockers(state: BoardState, holes: Point[]) {
  const ranks = new Map(state.order.map((id, rank) => [id, rank]))
  const result = new Map<number, number[]>()
  for (const { i, j } of crosses(state.pos, holes)) {
    const [below, above] = ranks.get(i)! < ranks.get(j)! ? [i, j] : [j, i]
    result.set(below, [...(result.get(below) ?? []), above])
  }
  return result
}

// Follow the blocking chain to hilos which can actually be lifted now.
export function blockingFrontier(rope: number, blocked: Map<number, number[]>) {
  const seen = new Set<number>()
  const ready = new Set<number>()
  function visit(id: number) {
    if (seen.has(id)) return
    seen.add(id)
    const above = blocked.get(id)
    if (!above?.length) ready.add(id)
    else above.forEach(visit)
  }
  blocked.get(rope)?.forEach(visit)
  return [...ready]
}

export function lift(
  state: BoardState,
  step: Move,
  holes: Point[],
): BoardState {
  const rope = step[0] & ~1
  if (blockers(state, holes).has(rope)) return state
  const pos = move(state.pos, step, holes.length)
  if (pos === state.pos) return state
  return { pos, order: [...state.order.filter((id) => id !== rope), rope] }
}

export function layeredHint(
  state: BoardState,
  goal: number[],
  holes: Point[],
  solution: Move[],
): Move | undefined {
  // Try a shorter direct placement route first, but only if the entire
  // route is legal under the new rule. Otherwise follow the proven route.
  const path = route(state.pos, goal, holes.length)
  let current = state
  for (const step of path) {
    const next = lift(current, step, holes)
    if (next === current) return solution[0]
    current = next
  }
  return path[0]
}
