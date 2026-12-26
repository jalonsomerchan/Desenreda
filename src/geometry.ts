export type Point = { x: number; y: number }
export function ring(n: number): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n
    const r = n === 14 ? 242 : n === 22 ? 249 : 258
    return { x: 300 + r * Math.sin(a), y: 300 - r * Math.cos(a) }
  })
}
export function intersection(a: Point, b: Point, c: Point, d: Point) {
  const x = b.x - a.x,
    y = b.y - a.y,
    u = d.x - c.x,
    v = d.y - c.y
  const det = x * v - y * u
  if (Math.abs(det) < 1e-9) return
  const t = ((c.x - a.x) * v - (c.y - a.y) * u) / det
  const s = ((c.x - a.x) * y - (c.y - a.y) * x) / det
  if (Math.min(t, s, 1 - t, 1 - s) > 1e-9)
    return { x: a.x + x * t, y: a.y + y * t }
}
export function crosses(pos: number[], holes: Point[]) {
  const result = []
  for (let i = 0; i < pos.length; i += 2)
    for (let j = 0; j < i; j += 2) {
      const point = intersection(
        holes[pos[i]],
        holes[pos[i + 1]],
        holes[pos[j]],
        holes[pos[j + 1]],
      )
      if (point) result.push({ i, j, ...point })
    }
  return result
}
