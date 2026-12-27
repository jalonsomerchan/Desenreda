import { colors } from './colors'
import {
  memo,
  useLayoutEffect,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react'
import { animate, motion } from 'motion/react'
import { Cap, Materials, Socket } from './Materials'
import { crosses, type Point } from './geometry'
import { blockers, blockingFrontier, type Move } from './rules'

const Rope = memo(function Rope({
  a,
  b,
  color,
  scale,
  active,
  drag,
  animated,
  won,
}: {
  a: Point
  b: Point
  color: string
  scale: number
  active: boolean
  drag: boolean
  animated: boolean
  won: boolean
}) {
  const [ends, set] = useState([a, b])
  const current = useRef(ends)
  useLayoutEffect(() => {
    const start = current.current
    const update = (t: number) => {
      const next = [a, b].map((p, i) => ({
        x: start[i].x + (p.x - start[i].x) * t,
        y: start[i].y + (p.y - start[i].y) * t,
      }))
      current.current = next
      set(next)
    }
    if (!animated) {
      update(1)
      return
    }
    if (drag) {
      // Keep the grip responsive while letting the final few pixels settle elastically.
      update(0.86)
      const follow = animate(0.86, 1, {
        type: 'spring',
        stiffness: 1500,
        damping: 49,
        onUpdate: update,
      })
      return () => follow.stop()
    }
    const control = animate(0, 1, {
      type: 'spring',
      stiffness: 440,
      damping: 25,
      onUpdate: update,
    })
    return () => control.stop()
  }, [a, b, drag, animated])
  const [p, q] = ends
  const angle = (Math.atan2(q.y - p.y, q.x - p.x) * 180) / Math.PI
  const w = Math.hypot(q.x - p.x, q.y - p.y) / scale
  return (
    <g>
      <g
        transform={`translate(${p.x} ${p.y}) rotate(${angle}) scale(${scale})`}
      >
        <motion.g
          animate={{
            scaleY:
              animated && won
                ? [1, 0.74, 1.22, 1]
                : active
                  ? drag
                    ? Math.max(0.84, 1.14 - w / 1600)
                    : 1.12
                  : 1,
          }}
          transition={{
            type: won ? 'tween' : 'spring',
            stiffness: 350,
            damping: 14,
          }}
        >
          <rect
            y="-6"
            width={w}
            height="21"
            rx="8"
            fill="#40170466"
            style={{ filter: drag ? 'none' : 'blur(3px)' }}
          />
          <rect
            y="-10"
            width={w}
            height="20"
            rx="6"
            fill={color}
            stroke="#3b081c99"
            strokeWidth="1.5"
          />
          <rect y="-10" width={w} height="20" fill="url(#twist)" />
          <rect y="-10" width={w} height="20" fill="url(#shine)" />
        </motion.g>
      </g>
      {ends.map((end, i) => (
        <g
          key={i}
          transform={`translate(${end.x} ${end.y}) scale(${scale * (active ? 1.13 : 1)})`}
        >
          <Cap color={color} />
        </g>
      ))}
    </g>
  )
})
type Props = {
  holes: Point[]
  pos: number[]
  order: number[]
  classic: boolean
  onMove: (m: Move) => void
  animated: boolean
  won: boolean
}
type Gesture = {
  pointer: number
  id: number
  start: Point
  tap: boolean
  moved: boolean
}
export default function Board({
  holes,
  pos,
  order,
  classic,
  onMove,
  animated,
  won,
}: Props) {
  const n = holes.length
  const scale = n === 14 ? 1.12 : n === 22 ? 0.89 : n === 32 ? 0.75 : 0.61
  const blocked = useMemo(
    () =>
      classic ? new Map<number, number[]>() : blockers({ pos, order }, holes),
    [pos, order, holes, classic],
  )
  const [denied, deny] = useState<number | null>(null)
  useEffect(() => {
    if (denied === null) return
    const timeout = setTimeout(() => deny(null), 2200)
    return () => clearTimeout(timeout)
  }, [denied])
  const [selected, select] = useState(-1)
  const [cursor, setCursor] = useState<Point>()
  const gesture = useRef<Gesture | null>(null)
  const frame = useRef(0)
  const [prev, remember] = useState(pos)
  const [sparks, flash] = useState<Point[]>([])
  function clear() {
    gesture.current = null
    cancelAnimationFrame(frame.current)
    select(-1)
    setCursor(undefined)
  }
  if (prev !== pos) {
    select(-1)
    deny(null)
    setCursor(undefined)
    const now = crosses(pos, holes)
    flash(
      animated
        ? crosses(prev, holes).filter(
            (old) => !now.some((h) => old.i === h.i && old.j === h.j),
          )
        : [],
    )
    remember(pos)
  }
  useLayoutEffect(() => {
    gesture.current = null
    return () => cancelAnimationFrame(frame.current)
  }, [pos, holes, animated])
  function point(e: PointerEvent<SVGSVGElement>) {
    return new DOMPoint(e.clientX, e.clientY).matrixTransform(
      e.currentTarget.getScreenCTM()!.inverse(),
    )
  }
  function near(p: Point) {
    let best = -1,
      dist = Math.min(62, 1200 / n)
    holes.forEach((h, i) => {
      const d = Math.hypot(h.x - p.x, h.y - p.y)
      if (d < dist) {
        best = i
        dist = d
      }
    })
    return best
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (gesture.current || won || e.button !== 0) return
    const start = point(e),
      hole = near(start),
      id = pos.indexOf(hole)
    if (hole < 0 || (id < 0 && selected < 0)) {
      clear()
      return
    }
    if (id >= 0 && blocked.has(id & ~1)) {
      clear()
      deny(id & ~1)
      return
    }
    deny(null)
    e.currentTarget.setPointerCapture(e.pointerId)
    gesture.current = {
      pointer: e.pointerId,
      id: id < 0 ? selected : id,
      start,
      tap: id < 0,
      moved: false,
    }
    if (id >= 0) select(id)
  }
  function track(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId || g.tap) return
    const p = point(e)
    if (!g.moved && Math.hypot(p.x - g.start.x, p.y - g.start.y) < 7) return
    g.moved = true
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const h = near(p)
      setCursor(h >= 0 && !pos.includes(h) ? holes[h] : p)
    })
  }
  function up(e: PointerEvent<SVGSVGElement>) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    gesture.current = null
    const h = near(point(e))
    if (!g.tap && !g.moved && h === pos[g.id]) return
    clear()
    if (h >= 0 && !pos.includes(h) && !blocked.has(g.id & ~1)) onMove([g.id, h])
  }
  const target = cursor ? near(cursor) : -1
  const ids = [...order]
  const chosen = selected & ~1
  if (selected >= 0 && !blocked.has(chosen))
    ids.push(...ids.splice(ids.indexOf(chosen), 1))
  const highlighted = denied === null ? [] : blockingFrontier(denied, blocked)
  const at = (i: number) => (selected === i && cursor ? cursor : holes[pos[i]])
  return (
    <div className="board-wrap">
      <svg
        className="board"
        viewBox="0 0 600 602"
        aria-label="Tablero de cuerdas"
        onPointerDown={down}
        onPointerMove={track}
        onPointerUp={up}
        onPointerCancel={clear}
        style={{ cursor: cursor ? 'grabbing' : undefined }}
      >
        <Materials />
        {holes.map(({ x, y }, i) => (
          <g key={i} transform={`translate(${x} ${y}) scale(${scale})`}>
            <Socket />
            {selected >= 0 && !pos.includes(i) && (
              <circle
                r="22"
                fill="none"
                stroke="#fff9cd"
                strokeWidth={target === i ? 7 : 3}
              />
            )}
          </g>
        ))}
        {ids.map((i) => (
          <g
            key={i}
            data-rope={i}
            data-blocked={blocked.has(i)}
            data-highlighted={highlighted.includes(i)}
            className={
              highlighted.includes(i)
                ? 'rope-blocker'
                : blocked.has(i)
                  ? 'rope-locked'
                  : undefined
            }
          >
            {highlighted.includes(i) && (
              <line
                x1={at(i).x}
                y1={at(i).y}
                x2={at(i + 1).x}
                y2={at(i + 1).y}
                stroke="#ffe29a"
                strokeWidth={38 * scale}
                strokeLinecap="round"
                opacity=".8"
              />
            )}
            <Rope
              a={at(i)}
              b={at(i + 1)}
              color={colors[i / 2]}
              scale={scale}
              active={chosen === i}
              drag={chosen === i && !!cursor}
              animated={animated}
              won={won}
            />
          </g>
        ))}
        {sparks.map(({ x, y }, i) => (
          <g key={pos.join() + i} transform={`translate(${x} ${y})`}>
            <motion.path
              d="M0 -21 Q2 -2 17 0 Q2 2 0 21 Q-2 2 -17 0 Q-2 -2 0 -21"
              fill="white"
              initial={{ scale: 0 }}
              animate={{ scale: [0, 1, 0], opacity: [1, 1, 0] }}
              transition={{ duration: 0.46 }}
            />
          </g>
        ))}
        {pos.map(
          (hole, id) =>
            blocked.has(id & ~1) && (
              <g
                key={id}
                transform={`translate(${holes[hole].x} ${holes[hole].y}) scale(${scale})`}
                pointerEvents="none"
              >
                <circle
                  r="11"
                  fill="#19263c"
                  stroke="#f6e8cd"
                  strokeWidth="1.5"
                />
                <path
                  d="M-4 -1 V-4 A4 4 0 0 1 4 -4 V-1"
                  fill="none"
                  stroke="#f6e8cd"
                  strokeWidth="2"
                />
                <rect
                  x="-6"
                  y="-1"
                  width="12"
                  height="8"
                  rx="2"
                  fill="#f6e8cd"
                />
              </g>
            ),
        )}
        {holes.map(({ x, y }, i) => (
          <circle
            key={i}
            data-hole={i}
            data-end={pos.indexOf(i)}
            data-locked={pos.includes(i) && blocked.has(pos.indexOf(i) & ~1)}
            cx={x}
            cy={y}
            r={Math.min(43, 790 / n)}
            fill="transparent"
            style={{
              cursor: cursor
                ? 'grabbing'
                : pos.includes(i)
                  ? blocked.has(pos.indexOf(i) & ~1)
                    ? 'not-allowed'
                    : 'grab'
                  : selected >= 0
                    ? 'pointer'
                    : 'default',
            }}
          />
        ))}
      </svg>
      {denied !== null && highlighted.length > 0 && (
        <div className="blocked-notice" role="status">
          Aparta primero{' '}
          {highlighted.length === 1
            ? 'el hilo resaltado'
            : 'los hilos resaltados'}
        </div>
      )}
    </div>
  )
}
