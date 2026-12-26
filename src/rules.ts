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
