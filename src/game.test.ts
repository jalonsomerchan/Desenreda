import { test, expect, vi } from 'vitest'
import { intersection, crosses } from './geometry'
import { move, route } from './rules'
import { generate, levels } from './generator'
import { load, save, fresh, replay } from './storage'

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
