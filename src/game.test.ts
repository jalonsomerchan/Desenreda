import { test, expect, vi } from 'vitest'
import { intersection, crosses, ring } from './geometry'
import {
  move,
  route,
  lift,
  blockers,
  blockingFrontier,
  layeredHint,
  type Move,
} from './rules'
import { generate, levels } from './generator'
import { load, save, fresh, replay, replayState } from './storage'

test('solo cuenta intersecciones interiores', () => {
  const a = { x: 0, y: 0 },
    b = { x: 2, y: 2 },
    c = { x: 0, y: 2 },
    d = { x: 2, y: 0 }
  expect(intersection(a, b, c, d)).toEqual({ x: 1, y: 1 })
  expect(intersection(a, b, b, c)).toBeUndefined()
  expect(intersection(a, c, d, b)).toBeUndefined()
  expect(intersection(a, b, a, b)).toBeUndefined()
})
test('un extremo por agujero', () => {
  const pos = [1, 2]
  expect(move(pos, [0, 2], 4)).toBe(pos)
  expect(move(pos, [0, -1], 4)).toBe(pos)
  expect(move(pos, [0, 3], 4)).toEqual([3, 2])
})
levels.forEach(({ n, ropes, min, max, steps }, level) =>
  test('mezcla reversible ' + level, () => {
    for (let seed = 0; seed < 100; seed++) {
      const { pos, inverse, goal, holes } = generate(level, seed)
      expect(generate(level, seed).pos).toEqual(pos)
      expect(holes.length).toBe(n)
      expect(new Set(pos).size).toBe(ropes * 2)
      expect(inverse.length).toBe(steps)
      const count = crosses(pos, holes).length
      expect(count >= min && count <= max).toBe(true)
      expect(crosses(goal, holes)).toHaveLength(0)
      for (const path of [inverse, route(pos, goal, n)]) {
        let p = pos
        for (const step of path) {
          const next = move(p, step, n)
          if (next === p) throw Error('Paso inválido')
          p = next
        }
        expect(p).toEqual(goal)
      }
    }
  }),
)
test('recupera historial, dificultad y pistas', () => {
  let data = ''
  vi.stubGlobal('localStorage', {
    setItem: (_: string, s: string) => (data = s),
    getItem: () => data,
  })
  const g = fresh(2, 34)
  g.history = generate(2, 34).inverse.slice(0, 4)
  g.hints = 1
  save(g)
  expect(load()).toEqual(g)
  expect(replay(load()!)).toEqual(replay(g))
  data = '!'
  expect(load()).toBeNull()
  vi.unstubAllGlobals()
})

test('cada cruce respeta el orden; un hilo inferior no puede moverse', () => {
  const holes = ring(8)
  const state = { pos: [0, 4, 2, 6], order: [0, 2] }
  expect(blockers(state, holes).get(0)).toEqual([2])
  expect(lift(state, [0, 1], holes)).toBe(state)
  expect(lift(state, [1, 5], holes)).toBe(state)
  const next = lift(state, [2, 7], holes)
  expect(next.order).toEqual([0, 2])
  expect(lift(next, [3, 5], holes)).not.toBe(next)
})
levels.forEach(({ n }, level) =>
  test(
    'ruta certificada y pistas bajo la regla de capas: ' + level,
    () => {
      for (let seed = 0; seed < 1000; seed++) {
        const puzzle = generate(level, seed)
        let state = { pos: puzzle.pos, order: puzzle.order }
        for (const step of puzzle.inverse) {
          const next = lift(state, step, puzzle.holes)
          if (next === state)
            throw Error('Inversa bloqueada: ' + level + '/' + seed)
          state = next
        }
        expect(state.pos).toEqual(puzzle.goal)
        // Arbitrary legal moves, including crossing previously unconnected
        // ropes, must never destroy the certified route.
        const game = fresh(level, seed)
        state = { pos: puzzle.pos, order: puzzle.order }
        for (let k = 0; k < 20; k++) {
          const blocked = blockers(state, puzzle.holes)
          const freeEnds = state.pos
            .map((_, i) => i)
            .filter((i) => !blocked.has(i & ~1))
          const vacant = Array.from({ length: n }, (_, i) => i).filter(
            (i) => !state.pos.includes(i),
          )
          const step: Move = [
            freeEnds[(seed + 7 * k) % freeEnds.length],
            vacant[(seed * 3 + k) % vacant.length],
          ]
          const next = lift(state, step, puzzle.holes)
          if (next === state) throw Error('Movimiento libre rechazado')
          game.history.push(step)
          state = next
        }
        const restored = replayState(game, puzzle)
        expect(restored.pos).toEqual(state.pos)
        expect(restored.order).toEqual(state.order)
        if (crosses(state.pos, puzzle.holes).length) {
          const hint = layeredHint(
            state,
            puzzle.goal,
            puzzle.holes,
            restored.solution,
          )
          expect(hint).toBeDefined()
          expect(lift(state, hint!, puzzle.holes)).not.toBe(state)
        }
        for (const step of restored.solution) {
          const next = lift(state, step, puzzle.holes)
          if (next === state)
            throw Error(
              'Solución bloqueada tras el juego: ' + level + '/' + seed,
            )
          state = next
        }
        expect(state.pos).toEqual(puzzle.goal)
      }
    },
    30000,
  ),
)
test('partidas antiguas conservan exactamente el tablero y sus movimientos', () => {
  const puzzle = generate(0, 195, true)
  const old = {
    level: 0,
    seed: 195,
    history: puzzle.inverse.slice(0, 3),
    hints: 2,
  }
  const expected = old.history.reduce(
    (pos, step) => move(pos, step, 14),
    puzzle.pos,
  )
  expect(replay(old)).toEqual(expected)
  expect(fresh(0, 195).rulesVersion).toBe(2)
})

test('la ayuda resalta únicamente bloqueadores que pueden moverse', () => {
  const blocked = new Map([
    [0, [2, 4]],
    [2, [4]],
    [4, [6]],
  ])
  expect(blockingFrontier(0, blocked)).toEqual([6])
  expect(blockingFrontier(6, blocked)).toEqual([])
})
