import { priceFor } from './content'

// Every option in the build studio, with its price (₹, incl. GST, fitted). Demo prices.

export const PAINTS = [
  { id: 'rosso', name: 'Rosso Fire', hex: '#9b0f14' },
  { id: 'midnight', name: 'Midnight Blue', hex: '#0d2347' },
  { id: 'glacier', name: 'Glacier White', hex: '#e9ecef' },
  { id: 'onyx', name: 'Onyx Black', hex: '#0b0c0e' },
  { id: 'gunmetal', name: 'Gunmetal', hex: '#3b4047' },
  { id: 'racing', name: 'Racing Green', hex: '#0f3b2a' },
  { id: 'sunburst', name: 'Sunburst Orange', hex: '#e0560f' },
  { id: 'lime', name: 'Acid Lime', hex: '#9bd11a' },
  { id: 'violet', name: 'Ultra Violet', hex: '#4a1a7a' },
  { id: 'sand', name: 'Desert Sand', hex: '#b59a74' },
]

export const FINISHES = [
  { id: 'gloss', name: 'Gloss', price: 0, note: 'Deep wet shine' },
  { id: 'metallic', name: 'Metallic', price: 18000, note: 'Fine silver flake' },
  { id: 'pearl', name: 'Pearl', price: 32000, note: 'Colour shifts in light' },
  { id: 'satin', name: 'Satin', price: 24000, note: 'Soft, low sheen' },
  { id: 'matte', name: 'Matte', price: 28000, note: 'Flat, no reflections' },
]
export const PAINT_PRICE = 75000 // full-body wrap / respray in a new colour, hatchback
export const CUSTOM_PAINT_PRICE = 12000 // extra for a custom-mixed shade

export const COATINGS = [
  { id: 'none', name: 'No coating', price: 0, gloss: 0 },
  // hatchback prices, same as the packages; scaled for sedans and SUVs
  { id: 'ceramic2', name: 'Ceramic, 2 yr', price: 24999, gloss: 0.7 },
  { id: 'ceramic5', name: 'Ceramic, 5 yr', price: 44999, gloss: 0.9 },
  { id: 'graphene7', name: 'Graphene, 7 yr', price: 64999, gloss: 1 },
]

export const ACCENTS = [
  { id: 'body', name: 'Body colour', price: 0 },
  { id: 'black', name: 'Gloss black', price: 9000 },
  { id: 'carbon', name: 'Carbon fibre', price: 42000 },
  { id: 'chrome', name: 'Dark chrome', price: 26000 },
]

export const STICKERS = [
  { id: 'stripes', name: 'Twin racing stripes', price: 14000 },
  { id: 'side', name: 'Side sweep livery', price: 18000 },
  { id: 'number', name: 'Race number roundel', price: 6000 },
  { id: 'text', name: 'Your own text', price: 4500 },
  { id: 'flames', name: 'Flame bonnet graphic', price: 12000 },
]
export const STICKER_COLOURS = ['#ffffff', '#0b0c0e', '#e3b23c', '#d7261e', '#1fa2ff', '#7de3c3', '#ff3da6']

export const HEADLIGHTS = [
  { id: 'white', name: 'Crystal 6000K', hex: '#eaf2ff', price: 0 },
  { id: 'warm', name: 'Warm 4300K', hex: '#ffd9a1', price: 3500 },
  { id: 'ice', name: 'Ice blue 8000K', hex: '#a9d4ff', price: 4500 },
  { id: 'yellow', name: 'Golden fog', hex: '#ffc400', price: 4500 },
]
export const GLOW_COLOURS = ['#00e5ff', '#7c4dff', '#ff1f6b', '#36ff8a', '#ffb000', '#ffffff']
export const UNDERGLOW_PRICE = 16000
export const LIGHTBAR_PRICE = 22000
export const SMOKED_TAIL_PRICE = 7500

export const FITTINGS = [
  { id: 'wing', name: 'Carbon rear wing', price: 48000 },
  { id: 'splitter', name: 'Front splitter lip', price: 19000 },
  { id: 'diffuser', name: 'Rear diffuser', price: 24000 },
  { id: 'rack', name: 'Roof rack', price: 21000 },
]
export const TINTS = [
  { id: 0, name: 'Clear', price: 0 },
  { id: 1, name: '70% (legal)', price: 6500 },
  { id: 2, name: '50%', price: 6500 },
  { id: 3, name: 'Limo 20%', price: 8500 },
]

export const SEATS = [
  { id: 'carmine', name: 'Carmine red', hex: '#7a0a10', price: 0 },
  { id: 'tan', name: 'Saddle tan', hex: '#8a5328', price: 38000 },
  { id: 'ivory', name: 'Ivory', hex: '#e8e0d0', price: 38000 },
  { id: 'black', name: 'Jet black', hex: '#141416', price: 28000 },
  { id: 'navy', name: 'Deep navy', hex: '#14213d', price: 38000 },
  { id: 'teal', name: 'Teal alcantara', hex: '#0d5c5a', price: 46000 },
]
export const AMBIENT_COLOURS = ['#ff2d55', '#00e5ff', '#7c4dff', '#ffb000', '#36ff8a', '#ffffff']
export const AMBIENT_PRICE = 14000
export const MATS_PRICE = 5500

export const SCREENS = [
  { id: 'off', name: 'Stock', price: 0 },
  { id: 'nav', name: 'Navigation', price: 26000 },
  { id: 'music', name: 'Music', price: 26000 },
  { id: 'drive', name: 'Drive stats', price: 26000 },
]
export const LED_PRICE = 15000 // rear scrolling LED message board

export const RIMS = [
  { id: 'black', name: 'Satin black', hex: '#141518', metal: 0.6, rough: 0.45, price: 0 },
  { id: 'silver', name: 'Hyper silver', hex: '#c9ccd1', metal: 1, rough: 0.22, price: 18000 },
  { id: 'gold', name: 'Bronze gold', hex: '#a8812f', metal: 1, rough: 0.3, price: 24000 },
  { id: 'gun', name: 'Gunmetal', hex: '#3d4248', metal: 1, rough: 0.35, price: 18000 },
  { id: 'chrome', name: 'Mirror chrome', hex: '#f2f4f7', metal: 1, rough: 0.04, price: 36000 },
]
export const TYRES = [
  { id: 'street', name: 'Street (stock)', price: 0 },
  { id: 'redline', name: 'Red line', price: 9000 },
  { id: 'whitewall', name: 'Thin white wall', price: 9000 },
  { id: 'sport', name: 'Semi-slick sport', price: 64000 },
]
export const WHEEL_SIZES = [
  { id: 18, name: '18"', scale: 0.96, price: 0 },
  { id: 19, name: '19"', scale: 1, price: 22000 },
  { id: 20, name: '20"', scale: 1.05, price: 46000 },
]
export const CALIPERS = ['#8f0d0d', '#d7261e', '#e3b23c', '#1fa2ff', '#36ff8a', '#111214']
export const STANCES = [
  { id: 0, name: 'Stock', drop: 0, price: 0 },
  { id: 1, name: 'Lowered 30 mm', drop: 0.03, price: 32000 },
  { id: 2, name: 'Slammed 60 mm', drop: 0.06, price: 68000 },
]

export const EXHAUSTS = [
  { id: 'none', name: 'Stock (hidden)', price: 0, note: 'Quiet and hidden' },
  { id: 'dual', name: 'Dual chrome tips', price: 28000, note: 'Clean, mild rumble' },
  { id: 'quad', name: 'Quad carbon tips', price: 56000, note: 'Deep and loud' },
  { id: 'titan', name: 'Titanium burnt', price: 89000, note: 'Race pitch, pops and flames' },
]

export const DEFAULT_BUILD = {
  car: { brand: '', model: '', body: 'c' }, // '' = our concept car
  paint: '#9b0f14',
  paintId: 'rosso',
  finish: 'metallic',
  coating: 'ceramic5',
  accent: 'black',
  stickers: [],
  stickerColour: '#ffffff',
  stickerText: 'SHEEN LAB',
  raceNumber: '27',
  headlights: true,
  headColour: 'white',
  underglow: false,
  glowColour: '#00e5ff',
  lightbar: false,
  smokedTail: false,
  fittings: [],
  tint: 1,
  seats: 'carmine',
  ambient: true,
  ambientColour: '#ff2d55',
  mats: false,
  screen: 'nav',
  led: false,
  ledText: 'JUST COATED',
  rims: 'black',
  tyre: 'street',
  wheelSize: 19,
  caliper: '#8f0d0d',
  stance: 0,
  exhaust: 'dual',
}

const find = (list, id) => list.find((x) => x.id === id)

// Line items for the summary. Only what differs from a bare car costs money.
// Paint, coating and window film scale with the car's size (hatch / sedan / SUV).
export function lineItems(b, size = 'sedan') {
  const sized = (p) => (p ? priceFor(p, size) : 0)
  const items = []
  const custom = !PAINTS.some((p) => p.hex === b.paint)
  items.push({ k: 'Paint', v: `${custom ? 'Custom shade' : find(PAINTS, b.paintId)?.name ?? 'Custom'} · ${find(FINISHES, b.finish).name}`, p: sized(PAINT_PRICE + find(FINISHES, b.finish).price) + (custom ? CUSTOM_PAINT_PRICE : 0) })
  const c = find(COATINGS, b.coating)
  if (c.price) items.push({ k: 'Coating', v: c.name, p: sized(c.price) })
  const a = find(ACCENTS, b.accent)
  if (a.price) items.push({ k: 'Roof & trims', v: a.name, p: a.price })
  b.stickers.forEach((s) => {
    const st = find(STICKERS, s)
    items.push({ k: 'Sticker', v: st.name, p: st.price })
  })
  const h = find(HEADLIGHTS, b.headColour)
  if (h.price) items.push({ k: 'Headlights', v: h.name, p: h.price })
  if (b.underglow) items.push({ k: 'Lights', v: 'Underglow kit', p: UNDERGLOW_PRICE })
  if (b.lightbar) items.push({ k: 'Lights', v: 'Roof LED light bar', p: LIGHTBAR_PRICE })
  if (b.smokedTail) items.push({ k: 'Lights', v: 'Smoked tail lights', p: SMOKED_TAIL_PRICE })
  b.fittings.forEach((f) => {
    const ft = find(FITTINGS, f)
    items.push({ k: 'Fitting', v: ft.name, p: ft.price })
  })
  const t = find(TINTS, b.tint)
  if (t.price) items.push({ k: 'Window film', v: t.name, p: sized(t.price) })
  const s = find(SEATS, b.seats)
  if (s.price) items.push({ k: 'Interior', v: `${s.name} upholstery`, p: s.price })
  if (b.ambient) items.push({ k: 'Interior', v: 'Ambient lighting', p: AMBIENT_PRICE })
  if (b.mats) items.push({ k: 'Interior', v: '7D floor mats', p: MATS_PRICE })
  const sc = find(SCREENS, b.screen)
  if (sc.price) items.push({ k: 'LED screen', v: `12.3" touchscreen, ${sc.name}`, p: sc.price })
  if (b.led) items.push({ k: 'LED screen', v: 'Rear scrolling LED board', p: LED_PRICE })
  const r = find(RIMS, b.rims)
  if (r.price) items.push({ k: 'Wheels', v: `${r.name} rims`, p: r.price })
  const ws = find(WHEEL_SIZES, b.wheelSize)
  if (ws.price) items.push({ k: 'Wheels', v: `${ws.name} upgrade`, p: ws.price })
  const ty = find(TYRES, b.tyre)
  if (ty.price) items.push({ k: 'Tyres', v: ty.name, p: ty.price })
  const st = find(STANCES, b.stance)
  if (st.price) items.push({ k: 'Suspension', v: st.name, p: st.price })
  const e = find(EXHAUSTS, b.exhaust)
  if (e.price) items.push({ k: 'Silencer', v: e.name, p: e.price })
  return items
}
export const total = (b, size) => lineItems(b, size).reduce((s, i) => s + i.p, 0)
export { find }
