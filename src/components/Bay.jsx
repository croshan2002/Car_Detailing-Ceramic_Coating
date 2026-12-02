import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { SHOP } from '../lib/content'
import SceneBoundary from './SceneBoundary'

const Scene = lazy(() => import('../three/Scene'))
const DONE = 0.7
const ease = [0.23, 1, 0.32, 1]

export default function Bay({ theme, mounted }) {
  const ref = useRef()
  const [active, setActive] = useState(true)
  const [progress, setProgress] = useState(0)
  const [done, setDone] = useState(false)
  const [beads, setBeads] = useState(false)
  const [autoTick, setAutoTick] = useState(0)
  const [resetTick, setResetTick] = useState(0)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '100px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  const onProgress = useCallback((p) => {
    setProgress(p)
    if (p >= DONE) setDone(true)
  }, [])

  const reset = () => {
    setDone(false)
    setBeads(false)
    setResetTick((t) => t + 1)
  }
  const pct = Math.round((done ? 1 : progress) * 100)

  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="hero__copy">
        <h1 id="hero-title" className="h1">
          Ceramic coating and detailing in HSR Layout, Bengaluru
        </h1>
        <p className="summary">{SHOP.summary}</p>
      </div>

      <div className="bay" ref={ref}>
        {mounted && (
          <SceneBoundary>
            <Suspense fallback={null}>
              <Scene theme={theme} onProgress={onProgress} reveal={done} wide={done && !beads} autoTick={autoTick} resetTick={resetTick} beads={beads} active={active} />
            </Suspense>
          </SceneBoundary>
        )}

        <div className="bay__panel">
          <AnimatePresence mode="popLayout" initial={false}>
            {!done ? (
              <motion.div
                key="wipe"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.22, ease }}
              >
                <p className="bay__title">Wipe the panel</p>
                <p className="bay__text">Drag across the dusty door. Under the grime is paint that has been corrected and coated.</p>
              </motion.div>
            ) : (
              <motion.div
                key="done"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                transition={{ duration: 0.22, ease }}
              >
                <p className="bay__title">That is a coated finish</p>
                <p className="bay__text">Now rinse it. On ceramic, water pulls into tight round beads and rolls off, taking dirt with it.</p>
              </motion.div>
            )}
          </AnimatePresence>
          <div className="meter" role="progressbar" aria-label="Panel cleaned" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <span style={{ transform: `scaleX(${pct / 100})` }} />
          </div>
          <p className="meter__label">
            <b>{pct}%</b> clean
          </p>
          <div className="bay__actions">
            {!done ? (
              <button className="btn btn--sm" onClick={() => setAutoTick((t) => t + 1)}>
                Wipe it for me
              </button>
            ) : (
              <button className="btn btn--sm" aria-pressed={beads} onClick={() => setBeads((b) => !b)}>
                {beads ? 'Dry it' : 'Rinse it'}
              </button>
            )}
            <button className="link" onClick={reset} disabled={!progress && !done}>
              Make it dirty again
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
