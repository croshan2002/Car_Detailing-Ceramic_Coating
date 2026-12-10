import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  ACCENTS,
  AMBIENT_COLOURS,
  CALIPERS,
  COATINGS,
  DEFAULT_BUILD,
  EXHAUSTS,
  FINISHES,
  FITTINGS,
  GLOW_COLOURS,
  HEADLIGHTS,
  PAINTS,
  RIMS,
  SCREENS,
  SEATS,
  STANCES,
  STICKERS,
  STICKER_COLOURS,
  TINTS,
  TYRES,
  WHEEL_SIZES,
  lineItems,
  total,
} from '../lib/garage'
import { SHOP, inr, priceFor } from '../lib/content'
import { modelFor } from '../lib/carModels'
import { BODIES, BRANDS, MODEL_COUNT, POPULAR_IN_INDIA, modelsOf } from '../lib/cars'
import { rev } from '../lib/engine'
import SceneBoundary from './SceneBoundary'

const Garage = lazy(() => import('../three/Garage'))
const ease = [0.23, 1, 0.32, 1]

const TABS = [
  { id: 'paint', label: 'Paint', view: 'front' },
  { id: 'stickers', label: 'Stickers', view: 'side' },
  { id: 'lights', label: 'Lights', view: 'lights' },
  { id: 'fittings', label: 'Fittings', view: 'rear' },
  { id: 'interior', label: 'Interior', view: 'interior' },
  { id: 'screen', label: 'LED screen', view: 'interior' },
  { id: 'wheels', label: 'Tyres & wheels', view: 'wheel' },
  { id: 'exhaust', label: 'Silencer', view: 'exhaust' },
]
const VIEW_BUTTONS = [
  ['front', 'Front'],
  ['side', 'Side'],
  ['rear', 'Rear'],
  ['top', 'Top'],
  ['interior', 'Inside'],
]

function reducer(state, a) {
  if (a.reset) return { ...DEFAULT_BUILD, car: state.car }
  if (a.toggle) {
    const list = state[a.toggle]
    return { ...state, [a.toggle]: list.includes(a.id) ? list.filter((x) => x !== a.id) : [...list, a.id] }
  }
  return { ...state, ...a }
}

/* ---------- small controls ---------- */
const Group = ({ title, hint, children }) => (
  <fieldset className="opt">
    <legend className="opt__title">
      {title}
      {hint && <span className="opt__hint">{hint}</span>}
    </legend>
    {children}
  </fieldset>
)

const Swatches = ({ name, list, value, onPick, label = (c) => c, custom }) => (
  <div className="swatches">
    {list.map((c) => {
      const hex = typeof c === 'string' ? c : c.hex
      const id = typeof c === 'string' ? c : c.id
      return (
        <label key={id} className="swatch" title={label(c)}>
          <input type="radio" name={name} checked={value === id} onChange={() => onPick(c)} />
          <span style={{ '--c': hex }} />
          <span className="sr-only">{label(c)}</span>
        </label>
      )
    })}
    {custom && (
      <label className="swatch swatch--custom" title="Pick any colour">
        <input type="color" value={custom.value} onChange={(e) => custom.onChange(e.target.value)} />
        <span style={{ '--c': custom.value }} />
        <span className="sr-only">Custom colour</span>
      </label>
    )}
  </div>
)

const Choice = ({ name, list, value, onPick, cols = 2 }) => (
  <div className="choices" style={{ '--cols': cols }}>
    {list.map((o) => (
      <label key={o.id} className="choice">
        <input type="radio" name={name} checked={value === o.id} onChange={() => onPick(o.id)} />
        <span className="choice__body">
          <span className="choice__name">{o.name}</span>
          <span className="choice__meta">{o.note ? o.note : o.price ? `+${inr(o.price)}` : 'Included'}</span>
        </span>
      </label>
    ))}
  </div>
)

const Toggle = ({ label, meta, checked, onChange }) => (
  <label className="toggle">
    <span>
      <span className="toggle__label">{label}</span>
      {meta && <span className="toggle__meta">{meta}</span>}
    </span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    <span className="toggle__track" aria-hidden="true" />
  </label>
)

/* ---------- the tabs ---------- */
/* ---------- your car ---------- */
const OTHER = '__other'
const OTHER_BODIES = ['h', 's', 'u', 'm', 'p', 'c']

function CarPicker({ car, onChange, exact }) {
  const brandKnown = !car.brand || BRANDS.includes(car.brand)
  const brandValue = !car.brand ? '' : brandKnown ? car.brand : OTHER
  const models = brandKnown && car.brand ? modelsOf(car.brand) : []
  const modelKnown = models.some((m) => m.name === car.model)
  const modelValue = !car.model ? '' : modelKnown ? car.model : OTHER
  const custom = brandValue === OTHER || modelValue === OTHER

  const pickBrand = (v) => {
    if (!v) return onChange({ brand: '', model: '', body: 'c' })
    if (v === OTHER) return onChange({ brand: ' ', model: ' ', body: 's' })
    onChange({ brand: v, model: '', body: car.body })
  }
  const pickModel = (v) => {
    if (v === OTHER) return onChange({ ...car, model: ' ', body: car.body === 'c' ? 's' : car.body })
    const m = models.find((x) => x.name === v)
    onChange({ ...car, model: v, body: m ? m.body : car.body })
  }

  return (
    <div className="car">
      <div className="car__row">
        <label className="field">
          <span className="field__label">Brand</span>
          <select className="select" value={brandValue} onChange={(e) => pickBrand(e.target.value)}>
            <option value="">Concept car (demo)</option>
            <optgroup label="Popular in India">
              {POPULAR_IN_INDIA.map((x) => (
                <option key={`p-${x}`} value={x}>{x}</option>
              ))}
            </optgroup>
            <optgroup label={`All brands · ${BRANDS.length}`}>
              {BRANDS.map((x) => (
                <option key={x} value={x}>{x}</option>
              ))}
            </optgroup>
            <option value={OTHER}>Other / not listed</option>
          </select>
        </label>
        <label className="field">
          <span className="field__label">Model</span>
          <select className="select" value={modelValue} disabled={!car.brand || brandValue === OTHER} onChange={(e) => pickModel(e.target.value)}>
            <option value="" disabled>
              {car.brand ? 'Pick a model' : '—'}
            </option>
            {models.map((m) => (
              <option key={m.name} value={m.name}>{m.name}</option>
            ))}
            {car.brand && <option value={OTHER}>Other / not listed</option>}
          </select>
        </label>
      </div>
      {custom && (
        <div className="car__row">
          {brandValue === OTHER && (
            <label className="field">
              <span className="field__label">Brand name</span>
              <input className="input" value={car.brand.trim()} placeholder="e.g. Force" onChange={(e) => onChange({ ...car, brand: e.target.value || ' ' })} />
            </label>
          )}
          <label className="field">
            <span className="field__label">Model name</span>
            <input className="input" value={car.model.trim()} placeholder="e.g. Gurkha" onChange={(e) => onChange({ ...car, model: e.target.value || ' ' })} />
          </label>
          <label className="field">
            <span className="field__label">Body</span>
            <select className="select" value={car.body} onChange={(e) => onChange({ ...car, body: e.target.value })}>
              {OTHER_BODIES.map((k) => (
                <option key={k} value={k}>{BODIES[k].name}</option>
              ))}
            </select>
          </label>
        </div>
      )}
      <p className="small car__note">
        {BRANDS.length} brands, {MODEL_COUNT} models. {exact ? 'Exact 3D model of this car. Prices follow its size.' : "You see your car's real photo; colours, stickers and fittings are shown on a 3D stand-in of the same body type. Prices follow the car's size."}
      </p>
    </div>
  )
}

/* Real photo of the chosen car, from Wikipedia (CC-licensed, loaded in the visitor's browser) */
const photoCache = new Map()
function useCarPhoto(name) {
  const [state, setState] = useState({ status: 'idle' })
  useEffect(() => {
    if (!name) return setState({ status: 'idle' })
    if (photoCache.has(name)) return setState(photoCache.get(name))
    const ctl = new AbortController()
    setState({ status: 'loading' })
    const t = setTimeout(async () => {
      try {
        const q = encodeURIComponent(`${name} car`)
        const r = await fetch(
          `https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${q}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=1200`,
          { signal: ctl.signal },
        )
        const pages = Object.values((await r.json()).query?.pages || {}).sort((a, b) => a.index - b.index)
        const hit = pages.find((p) => p.thumbnail)
        const res = hit ? { status: 'ok', url: hit.thumbnail.source, title: hit.title } : { status: 'none' }
        photoCache.set(name, res)
        setState(res)
      } catch (e) {
        if (e.name !== 'AbortError') setState({ status: 'none' })
      }
    }, 350)
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [name])
  return state
}

const EXACT_TABS = ['paint', 'lights', 'wheels']
function Options({ tab, b, set, size, exact }) {
  if (exact && !EXACT_TABS.includes(tab))
    return <p className="small car__note">This exact 3D model supports colour, finish, coating, lights, rims, window film and stance.Stickers, fittings, interior, LED screen, tyres and silencer need the concept car: pick "Concept car" as the brand to try them.</p>
  return <OptionsInner tab={tab} b={b} set={set} size={size} exact={exact} />
}

function OptionsInner({ tab, b, set, size }) {
  const sized = (list) => list.map((o) => (o.price ? { ...o, price: priceFor(o.price, size) } : o))
  switch (tab) {
    case 'paint':
      return (
        <>
          <Group title="Body colour" hint={PAINTS.find((p) => p.hex === b.paint)?.name || 'Custom shade'}>
            <Swatches
              name="paint"
              list={PAINTS}
              value={b.paintId}
              label={(p) => p.name}
              onPick={(p) => set({ paint: p.hex, paintId: p.id })}
              custom={{ value: b.paint, onChange: (hex) => set({ paint: hex, paintId: 'custom' }) }}
            />
          </Group>
          <Group title="Finish">
            <Choice name="finish" list={sized(FINISHES)} value={b.finish} onPick={(finish) => set({ finish })} cols={3} />
          </Group>
          <Group title="Ceramic coating" hint="Watch the reflections sharpen">
            <Choice name="coating" list={sized(COATINGS)} value={b.coating} onPick={(coating) => set({ coating })} />
          </Group>
          <Group title="Roof, mirrors & lower trims">
            <Choice name="accent" list={ACCENTS} value={b.accent} onPick={(accent) => set({ accent })} />
          </Group>
        </>
      )
    case 'stickers':
      return (
        <>
          <Group title="Stickers & graphics" hint="Pick any">
            <div className="checks">
              {STICKERS.map((s) => (
                <label key={s.id} className="check">
                  <input type="checkbox" checked={b.stickers.includes(s.id)} onChange={() => set({ toggle: 'stickers', id: s.id })} />
                  <span className="check__box" aria-hidden="true" />
                  <span className="check__name">{s.name}</span>
                  <span className="check__price">+{inr(s.price)}</span>
                </label>
              ))}
            </div>
          </Group>
          <Group title="Sticker colour">
            <Swatches name="stc" list={STICKER_COLOURS} value={b.stickerColour} onPick={(c) => set({ stickerColour: c })} custom={{ value: b.stickerColour, onChange: (c) => set({ stickerColour: c }) }} />
          </Group>
          <div className="fields">
            <label className="field">
              <span>Your text</span>
              <input value={b.stickerText} maxLength={18} onChange={(e) => set({ stickerText: e.target.value.toUpperCase(), stickers: b.stickers.includes('text') ? b.stickers : [...b.stickers, 'text'] })} />
            </label>
            <label className="field field--short">
              <span>Number</span>
              <input value={b.raceNumber} inputMode="numeric" maxLength={3} onChange={(e) => set({ raceNumber: e.target.value.replace(/\D/g, ''), stickers: b.stickers.includes('number') ? b.stickers : [...b.stickers, 'number'] })} />
            </label>
          </div>
        </>
      )
    case 'lights':
      return (
        <>
          <Toggle label="Headlights & tail lights" meta="Switch them on to see the beam" checked={b.headlights} onChange={(headlights) => set({ headlights })} />
          <Group title="Headlight bulbs">
            <Choice name="head" list={HEADLIGHTS} value={b.headColour} onPick={(headColour) => set({ headColour, headlights: true })} />
          </Group>
          <Toggle label="Underglow kit" meta={`+${inr(16000)}`} checked={b.underglow} onChange={(underglow) => set({ underglow })} />
          <Group title="Underglow colour">
            <Swatches name="glow" list={GLOW_COLOURS} value={b.glowColour} onPick={(c) => set({ glowColour: c, underglow: true })} custom={{ value: b.glowColour, onChange: (c) => set({ glowColour: c, underglow: true }) }} />
          </Group>
          <Toggle label="Roof LED light bar" meta={`+${inr(22000)}`} checked={b.lightbar} onChange={(lightbar) => set({ lightbar })} />
          <Toggle label="Smoked tail lights" meta={`+${inr(7500)}`} checked={b.smokedTail} onChange={(smokedTail) => set({ smokedTail })} />
        </>
      )
    case 'fittings':
      return (
        <>
          <Group title="Body kit" hint="Carbon fibre">
            <div className="checks">
              {FITTINGS.map((s) => (
                <label key={s.id} className="check">
                  <input type="checkbox" checked={b.fittings.includes(s.id)} onChange={() => set({ toggle: 'fittings', id: s.id })} />
                  <span className="check__box" aria-hidden="true" />
                  <span className="check__name">{s.name}</span>
                  <span className="check__price">+{inr(s.price)}</span>
                </label>
              ))}
            </div>
          </Group>
          <Group title="Window film">
            <Choice name="tint" list={sized(TINTS)} value={b.tint} onPick={(tint) => set({ tint })} />
          </Group>
          <Group title="Suspension">
            <Choice name="stance" list={STANCES} value={b.stance} onPick={(stance) => set({ stance })} cols={3} />
          </Group>
        </>
      )
    case 'interior':
      return (
        <>
          <Group title="Upholstery" hint={SEATS.find((s) => s.id === b.seats)?.name}>
            <Swatches name="seats" list={SEATS} value={b.seats} label={(s) => s.name} onPick={(s) => set({ seats: s.id })} />
          </Group>
          <Toggle label="Ambient lighting" meta={`64 colours · +${inr(14000)}`} checked={b.ambient} onChange={(ambient) => set({ ambient })} />
          <Group title="Ambient colour">
            <Swatches name="amb" list={AMBIENT_COLOURS} value={b.ambientColour} onPick={(c) => set({ ambientColour: c, ambient: true })} custom={{ value: b.ambientColour, onChange: (c) => set({ ambientColour: c, ambient: true }) }} />
          </Group>
          <Toggle label="7D leather floor mats" meta={`+${inr(5500)}`} checked={b.mats} onChange={(mats) => set({ mats })} />
        </>
      )
    case 'screen':
      return (
        <>
          <Group title="12.3-inch touchscreen" hint="Wireless CarPlay & Android Auto">
            <Choice name="screen" list={SCREENS} value={b.screen} onPick={(screen) => set({ screen })} />
          </Group>
          <Toggle label="Rear LED message board" meta={`Scrolling text · +${inr(15000)}`} checked={b.led} onChange={(led) => set({ led })} />
          <label className="field">
            <span>Board message</span>
            <input value={b.ledText} maxLength={32} onChange={(e) => set({ ledText: e.target.value.toUpperCase(), led: true })} />
          </label>
        </>
      )
    case 'wheels':
      return (
        <>
          <Group title="Rims" hint={RIMS.find((r) => r.id === b.rims)?.name}>
            <Swatches name="rims" list={RIMS} value={b.rims} label={(r) => r.name} onPick={(r) => set({ rims: r.id })} />
          </Group>
          <Group title="Wheel size">
            <Choice name="ws" list={WHEEL_SIZES} value={b.wheelSize} onPick={(wheelSize) => set({ wheelSize })} cols={3} />
          </Group>
          <Group title="Tyres">
            <Choice name="tyre" list={TYRES} value={b.tyre} onPick={(tyre) => set({ tyre })} />
          </Group>
          <Group title="Brake calipers">
            <Swatches name="cal" list={CALIPERS} value={b.caliper} onPick={(c) => set({ caliper: c })} />
          </Group>
        </>
      )
    case 'exhaust':
      return (
        <Group title="Silencer & tips" hint="Press Rev to hear it">
          <Choice name="ex" list={EXHAUSTS} value={b.exhaust} onPick={(exhaust) => set({ exhaust })} cols={1} />
        </Group>
      )
    default:
      return null
  }
}

/* ---------- loader shown while the model streams in ---------- */
function Loading() {
  return (
    <div className="studio__loading" role="status">
      <span className="spinner" aria-hidden="true" />
      Loading the car
    </div>
  )
}

export default function Studio({ theme, mounted, size: pkgSize = 'hatch', setSize = () => {} }) {
  const [b, set] = useReducer(reducer, DEFAULT_BUILD)
  const [tab, setTab] = useState('paint')
  const [view, setViewRaw] = useState({ id: 'front', n: 0 })
  const setView = (id) => setViewRaw((v) => ({ id, n: v.n + 1 }))
  const [doors, setDoors] = useState(false)
  const [spin, setSpin] = useState(true)
  const [revving, setRevving] = useState(false)
  const [summary, setSummary] = useState(false)
  const [active, setActive] = useState(true)
  const ref = useRef()
  const [full, setFull] = useState(false)
  const [panelOpen, setPanelOpen] = useState(true)
  const [showPhoto, setShowPhoto] = useState(true)

  // Fullscreen: the real Fullscreen API where it exists, a fixed overlay where it doesn't (iPhone Safari)
  useEffect(() => {
    const sync = () => setFull(document.fullscreenElement === ref.current || document.webkitFullscreenElement === ref.current)
    document.addEventListener('fullscreenchange', sync)
    document.addEventListener('webkitfullscreenchange', sync)
    return () => {
      document.removeEventListener('fullscreenchange', sync)
      document.removeEventListener('webkitfullscreenchange', sync)
    }
  }, [])
  useEffect(() => {
    if (!full || document.fullscreenElement || document.webkitFullscreenElement) return
    const esc = (e) => e.key === 'Escape' && setFull(false)
    document.documentElement.classList.add('no-scroll')
    window.addEventListener('keydown', esc)
    return () => {
      document.documentElement.classList.remove('no-scroll')
      window.removeEventListener('keydown', esc)
    }
  }, [full])
  // The stage and the options panel go full screen together, so you can keep modifying the car
  const toggleFull = () => {
    const el = ref.current
    setPanelOpen(true)
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      ;(document.exitFullscreen || document.webkitExitFullscreen).call(document)
      return
    }
    if (full) return setFull(false)
    const req = el.requestFullscreen || el.webkitRequestFullscreen
    if (req) Promise.resolve(req.call(el)).catch(() => setFull(true))
    else setFull(true)
  }
  if (import.meta.env.DEV && typeof window !== 'undefined') window.__studio = { set, setView, setDoors, setSpin, doRev: () => doRevRef.current() }
  const doRevRef = useRef()

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '120px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  const pickTab = (t) => {
    setShowPhoto(false)
    setTab(t.id)
    setView(t.view)
    if (t.id === 'interior' || t.id === 'screen') setDoors(true)
  }
  const doRev = () => {
    if (revving) return
    const ms = rev(b.exhaust)
    if (view.id !== 'interior') setView('exhaust')
    setRevving(true)
    setTimeout(() => setRevving(false), Math.max(ms, 1200))
  }

  doRevRef.current = doRev
  const carName = `${b.car.brand.trim()} ${b.car.model.trim()}`.trim()
  const size = b.car.brand ? BODIES[b.car.body].size : pkgSize
  const pickCar = (car) => {
    set({ car })
    if (car.brand) setSize(BODIES[car.body].size)
    setView('side')
  }
  const exact = b.car.brand && b.car.model.trim() ? modelFor(b.car.brand, b.car.model) : null
  const photo = useCarPhoto(b.car.brand && b.car.model.trim() && !exact ? carName : '')
  useEffect(() => setShowPhoto(true), [carName])
  const photoOn = showPhoto && photo.status === 'ok'
  const items = lineItems(b, size)
  const sum = total(b, size)
  const sizeName = { hatch: 'Hatchback', sedan: 'Sedan', suv: 'SUV' }[size]
  const msg = encodeURIComponent(`Hi ${SHOP.name}, I'd like a quote for this build:\n• Car: ${carName || 'not chosen'} (${sizeName} pricing)\n${items.map((i) => `• ${i.k}: ${i.v}`).join('\n')}\nEstimate: ${inr(sum)}`)

  return (
    <section id="top" className="studio" aria-labelledby="studio-title">
      <div className="studio__head">
        <p className="eyebrow">Sheen Lab · HSR Layout, Bengaluru</p>
        <h1 id="studio-title" className="h1">
          Build it. Coat it. <em>Drive it.</em>
        </h1>
        <p className="summary">{SHOP.summary}</p>
      </div>

      <div className="studio__body" ref={ref} data-full={full} data-panel={panelOpen}>
        <div className="stage">
          {mounted && (
            <SceneBoundary>
              <Suspense fallback={<Loading />}>
                <Garage build={b} model={exact} view={view.id} viewTick={view.n} doors={doors} revving={revving} theme={theme} active={active} autoRotate={spin} />
              </Suspense>
            </SceneBoundary>
          )}
          {!mounted && <Loading />}

          <div className="stage__top">
            <div className="views" role="group" aria-label="Camera">
              {VIEW_BUTTONS.map(([id, l]) => (
                <button key={id} className="chip" aria-pressed={view.id === id} onClick={() => setView(id)}>
                  {l}
                </button>
              ))}
            </div>
            {photo.status !== 'idle' && photo.status !== 'none' && (
              <button className="chip" aria-pressed={photoOn} disabled={photo.status === 'loading'} onClick={() => setShowPhoto((v) => !v)}>
                {photo.status === 'loading' ? 'Finding photo…' : photoOn ? 'Customise in 3D' : 'Real photo'}
              </button>
            )}
            {full && (
              <button className="chip chip--icon chip--panel" aria-pressed={panelOpen} aria-controls="studio-panel" onClick={() => setPanelOpen((o) => !o)} title={panelOpen ? 'Hide options' : 'Show options'}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" />
                </svg>
                <span className="chip__label">{panelOpen ? 'Hide options' : 'Modify'}</span>
              </button>
            )}
            <button className="chip chip--icon" aria-pressed={full} onClick={toggleFull} aria-label={full ? 'Exit full screen' : 'Full screen'} title={full ? 'Exit full screen (Esc)' : 'Full screen'}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
              </svg>
              <span className="chip__label">{full ? 'Exit' : 'Full screen'}</span>
            </button>
          </div>

          <div className="stage__bottom">
            <button className="chip" aria-pressed={doors} onClick={() => setDoors((d) => !d)}>
              {doors ? 'Close doors' : 'Open doors'}
            </button>
            <button className="chip" aria-pressed={spin} onClick={() => setSpin((s) => !s)}>
              Turntable
            </button>
            <button className="chip chip--rev" data-on={revving} onClick={doRev}>
              <span className="rev__dot" aria-hidden="true" />
              Rev engine
            </button>
          </div>
          {photoOn && (
            <figure className="stage__photo">
              <img src={photo.url} alt={`${carName}, photo from Wikipedia`} decoding="async" />
              <figcaption>Photo: Wikipedia · {photo.title}</figcaption>
            </figure>
          )}
          {!photoOn && photo.status === 'ok' && (
            <button className="stage__thumb" onClick={() => setShowPhoto(true)} aria-label="Show the real photo of your car">
              <img src={photo.url} alt="" />
              <span>Real photo</span>
            </button>
          )}
          {carName && (
            <p className="stage__car" aria-live="polite">
              <b>{carName}</b>
              <span>{BODIES[b.car.body].name} · {exact ? 'exact 3D model' : photoOn ? 'real photo, tap Customise in 3D to modify' : 'shape preview'}</span>
            </p>
          )}
          <p className="stage__hint">Drag to turn · scroll or pinch to zoom</p>
        </div>

        <aside className="panel" id="studio-panel" aria-label="Customise your car" hidden={full && !panelOpen}>
          <CarPicker car={b.car} onChange={pickCar} exact={!!exact} />
          <div className="tabs" role="tablist" aria-label="Options">
            {TABS.map((t) => (
              <button key={t.id} role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id} aria-controls="panel-body" className="tab" onClick={() => pickTab(t)}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="panel__body" id="panel-body" role="tabpanel" aria-labelledby={`tab-${tab}`}>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, transform: 'translateY(6px)', filter: 'blur(2px)' }}
                animate={{ opacity: 1, transform: 'translateY(0px)', filter: 'blur(0px)' }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                transition={{ duration: 0.2, ease }}
                className="panel__inner"
              >
                <Options tab={tab} b={b} set={(a) => (setShowPhoto(false), set(a))} size={size} exact={!!exact} />
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="panel__foot">
            <button className="total" aria-expanded={summary} aria-controls="build-sheet" onClick={() => setSummary((s) => !s)}>
              <span className="total__label">Your build · {items.length} items</span>
              <span className="total__value">{inr(sum)}</span>
              <span className="total__chev" aria-hidden="true" />
            </button>
            <div id="build-sheet" className="sheet" data-open={summary}>
              <div>
                <ul className="sheet__list">
                  {items.map((i, n) => (
                    <li key={`${i.k}${i.v}${n}`}>
                      <span>
                        <b>{i.k}</b> {i.v}
                      </span>
                      <span>{inr(i.p)}</span>
                    </li>
                  ))}
                </ul>
                <button className="link" onClick={() => set({ reset: true })}>
                  Start over
                </button>
              </div>
            </div>
            <a className="btn btn--block" href={`https://wa.me/${SHOP.phone.replace(/\D/g, '')}?text=${msg}`} target="_blank" rel="noopener">
              Book this build on WhatsApp
            </a>
            <p className="small">Estimate incl. GST and fitting. Final quote after we see the car.</p>
          </div>
        </aside>
      </div>
    </section>
  )
}
