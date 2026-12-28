import { track, completion } from "./analytics";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import {
  House,
  Play,
  Plus,
  CircleHelp,
  Settings,
  ChevronDown,
  Shuffle,
  Footprints,
  Undo2,
  RotateCcw,
  Lightbulb,
  X,
  Check,
  Trophy,
  Volume2,
  Vibrate,
  Sparkles,
  Hand,
} from 'lucide-react'
import { motion } from 'motion/react'
import confetti from 'canvas-confetti'
import Board from './Board'
import { generate, levels } from './generator'
import { crosses } from './geometry'
import { fresh, load, replayState, save } from './storage'
import { move, lift, hint, layeredHint, type Move } from './rules'
import { sound } from './audio'
import { hasPwaUpdate, subscribePwaUpdate } from './pwa'

function preferences() {
  const defaults = {
    Sonido: true,
    Vibración: true,
    Animaciones: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  }
  try {
    return {
      ...defaults,
      ...JSON.parse(localStorage.getItem('prefs') || '{}'),
    } as typeof defaults
  } catch {
    return defaults
  }
}
function Brand() {
  return (
    <h1>
      <svg
        viewBox="0 0 56 48"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
      >
        <path
          stroke="#27e2c3"
          d="M7 32C-3 15 15 4 25 19L33 31C44 46 61 24 46 14"
        />
        <path stroke="#ff6864" d="M11 36Q19 40 27 24T44 11" />
      </svg>
      Desenreda
    </h1>
  )
}
const preview = fresh(0, 195)
export default function App() {
  const [saved, set] = useState(load)
  const [home, setHome] = useState(true)
  const game = saved ?? preview
  const [prefs, toggle] = useState(preferences)
  const [modal, open] = useState('')
  const { level, seed, history, hints } = game
  const { n, name } = levels[level]
  const classic = game.rulesVersion !== 2
  const puzzle = useMemo(
    () => generate(level, seed, classic),
    [level, seed, classic],
  )
  const board = useMemo(() => replayState(game, puzzle), [game, puzzle])
  const { pos, order } = board
  const hits = crosses(pos, puzzle.holes).length
  const animated = prefs.Animaciones
  const canContinue = !!saved && hits > 0
  const pwaUpdate = useSyncExternalStore(subscribePwaUpdate, hasPwaUpdate)
  const reloading = useRef(false)
  useEffect(() => {
    // Desenreda has no pause; wait until the player returns to the home screen.
    if (!pwaUpdate || reloading.current || !home || modal) return
    if (saved && !save(saved)) return
    try {
      localStorage.setItem('prefs', JSON.stringify(prefs))
    } catch {
      return
    }
    reloading.current = true
    window.location.reload()
  }, [pwaUpdate, home, modal, saved, prefs])
  useEffect(() => {
    if (saved) save(saved)
  }, [saved])
  useEffect(() => {
    try {
      localStorage.setItem('prefs', JSON.stringify(prefs))
    } catch {
      /* private mode */
    }
  }, [prefs])
  useEffect(() => {
    if (home || hits) return
    const timer = setTimeout(() => open('¡Desenredado!'), animated ? 850 : 0)
    return () => clearTimeout(timer)
  }, [hits, animated, home])
  function play(step: Move | undefined, isHint = false) {
    if (!step || (isHint && !hints)) return
    const next = classic
      ? move(pos, step, n)
      : lift(board, step, puzzle.holes).pos
    if (pos === next || !hits) return
    const win = !crosses(next, puzzle.holes).length
    if (isHint) track('hint_used', { level: level + 1 })
    if (win) completion({ level: level + 1 })
    set({
      ...game,
      history: [...history, step],
      hints: hints - Number(isHint),
    })
    if (prefs.Sonido) sound(win)
    if (prefs.Vibración) navigator.vibrate?.(win ? [24, 40, 36] : 12)
    if (win && animated)
      void confetti({ particleCount: 130, spread: 95, origin: { y: 0.63 } })
  }
  function start(i: number) {
    track('game_start', { level: i + 1 })
    set(!saved && i === 0 ? preview : fresh(i))
    setHome(false)
    open('')
  }
  const victory = modal === '¡Desenredado!'
  return (
    <>
      <header className={home ? 'homeHeader' : ''}>
        {!home && (
          <>
            <button aria-label="Inicio" onClick={() => setHome(true)}>
              <House />
            </button>
            <Brand />
          </>
        )}
        <button aria-label="Cómo jugar" onClick={() => open('Cómo jugar')}>
          <CircleHelp />
        </button>
        <button aria-label="Ajustes" onClick={() => open('Ajustes')}>
          <Settings />
        </button>
      </header>
      {pwaUpdate && !home && !modal && (
        <aside className="pwa-update-notice" role="status">
          Actualización lista · se aplicará al volver al inicio
        </aside>
      )}
      <main>
        {home ? (
          <motion.div
            className="home"
            initial={animated ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
          >
            <Brand />
            <div className="preview" inert aria-hidden="true">
              <Board
                key={seed}
                pos={pos}
                holes={puzzle.holes}
                order={order}
                classic={classic}
                animated={false}
                won={false}
                onMove={() => {}}
              />
            </div>
            <div className="actions">
              {canContinue && (
                <>
                  <div className="summary">
                    {name} · {history.length}{' '}
                    {history.length === 1 ? 'movimiento' : 'movimientos'} ·{' '}
                    {hits} {hits === 1 ? 'cruce' : 'cruces'}
                  </div>
                  <button className="gold" onClick={() => setHome(false)}>
                    <Play fill="currentColor" size={21} />
                    Continuar
                  </button>
                </>
              )}
              <button
                className={canContinue ? '' : 'gold'}
                onClick={() => open('Nueva partida')}
              >
                {canContinue ? (
                  <Plus />
                ) : (
                  <Play fill="currentColor" size={21} />
                )}{' '}
                Nueva partida
              </button>
            </div>
          </motion.div>
        ) : (
          <section>
            <div className="stats">
              <button className="level" onClick={() => open('Dificultad')}>
                <span className="bars">
                  {levels.map((l, i) => (
                    <i
                      key={l.name}
                      style={{
                        height: 6 + i * 4,
                        opacity: i <= level ? 1 : 0.24,
                      }}
                    />
                  ))}
                </span>
                {name}
                <ChevronDown size={17} />
              </button>
              <span>
                <Shuffle color="#ff7775" />
                <b>{hits}</b> Cruces
              </span>
              <span>
                <Footprints color="#46e0c7" />
                <b>{history.length}</b> Movimientos
              </span>
            </div>
            {classic && (
              <p className="classic-notice">
                Partida anterior · la nueva regla se aplica al empezar otra.
              </p>
            )}
            <Board
              key={level + '-' + seed}
              pos={pos}
              holes={puzzle.holes}
              order={order}
              classic={classic}
              animated={animated}
              won={!hits}
              onMove={play}
            />
            <nav>
              <button
                disabled={!history.length || !hits}
                onClick={() => { track('undo_used', { level: level + 1 }); set({ ...game, history: history.slice(0, -1) }) }}
              >
                <Undo2 />
                Deshacer
              </button>
              <button
                disabled={!hits}
                onClick={() => open('Reiniciar tablero')}
              >
                <RotateCcw />
                Reiniciar
              </button>
              <button
                className="gold"
                disabled={!hints || !hits}
                onClick={() =>
                  play(
                    classic
                      ? hint(
                          pos,
                          puzzle.goal,
                          n,
                          (p) => crosses(p, puzzle.holes).length,
                        )
                      : layeredHint(
                          board,
                          puzzle.goal,
                          puzzle.holes,
                          board.solution,
                        ),
                    true,
                  )
                }
              >
                <Lightbulb />
                Pista <small>{hints}</small>
              </button>
            </nav>
          </section>
        )}
      </main>
      {modal && (
        <div className="overlay" onClick={() => !victory && open('')}>
          <motion.article
            role="dialog"
            aria-modal="true"
            aria-label={modal}
            initial={animated ? { opacity: 0, y: 18 } : false}
            animate={{ opacity: 1, y: 0 }}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === 'Escape' && !victory && open('')}
          >
            {!victory && (
              <button
                autoFocus
                className="close"
                aria-label="Cerrar"
                onClick={() => open('')}
              >
                <X />
              </button>
            )}
            {victory && <Trophy color="#ffc34c" size={54} />}
            <h2>{modal}</h2>
            {modal === 'Nueva partida' && (
              <p>
                {canContinue
                  ? 'Al elegir dificultad, sustituirás la partida guardada.'
                  : 'Elige la dificultad'}
              </p>
            )}
            {(modal === 'Dificultad' || modal === 'Nueva partida') &&
              levels.map((l, i) => (
                <button
                  key={i}
                  className="row"
                  onClick={() => (!home && i === level ? open('') : start(i))}
                >
                  {l.name}
                  <em>
                    {l.ropes} cuerdas · {l.n} agujeros
                  </em>
                  {!home && level === i && <Check />}
                </button>
              ))}
            {modal === 'Ajustes' &&
              [Volume2, Vibrate, Sparkles].map((Icon, i) => {
                const k = (['Sonido', 'Vibración', 'Animaciones'] as const)[i]
                return (
                  <button
                    key={k}
                    className="row"
                    role="switch"
                    aria-checked={prefs[k]}
                    onClick={() => toggle({ ...prefs, [k]: !prefs[k] })}
                  >
                    <Icon />
                    {k}
                    <i className="switch" />
                  </button>
                )
              })}
            {modal === 'Ajustes' && <p style={{fontSize: "0.8rem", lineHeight: 1.4}}>Analítica de juego: contamos aperturas, acciones y resultados agregados, además del tipo de dispositivo y navegador. No guardamos tu IP, User-Agent completo ni identificadores en la analítica, ni usamos cookies de medición. Respetamos DNT y GPC del navegador.</p>}
{modal === 'Cómo jugar' && (
              <>
                <p>
                  <Shuffle />
                  Separa las cuerdas hasta que no quede ningún cruce. Solo
                  puedes mover una cuerda si no tiene otra encima. Las
                  bloqueadas están oscurecidas; tócalas para ver cuáles debes
                  apartar.
                </p>
                <p>
                  <Hand />
                  Arrastra un extremo a un agujero libre o toca primero el
                  extremo y después el agujero.
                </p>
                <p>
                  <Lightbulb />
                  Cada pista mueve un extremo libre hacia una solución. Tienes
                  tres por partida.
                </p>
                <button className="gold" onClick={() => open('')}>
                  Entendido
                </button>
              </>
            )}
            {modal === 'Reiniciar tablero' && (
              <>
                <p>
                  Volverás a la posición inicial y conservarás las pistas
                  restantes.
                </p>
                <button
                  className="gold"
                  onClick={() => {
                    track('restart', { level: level + 1 })
                    track('game_start', { level: level + 1 })
                    set({ ...game, history: [] })
                    open('')
                  }}
                >
                  Reiniciar
                </button>
              </>
            )}
            {victory && (
              <>
                <p>
                  {name} · {history.length} movimientos
                </p>
                <button className="gold" onClick={() => start(level)}>
                  Otra partida
                </button>
                <button
                  onClick={() => {
                    open('')
                    setHome(true)
                  }}
                >
                  <House />
                  Inicio
                </button>
              </>
            )}
          </motion.article>
        </div>
      )}
    </>
  )
}
