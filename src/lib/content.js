// Every fact on the page, in the JSON-LD and in llms.txt comes from this file.
export const SITE_URL = (
  (typeof process !== 'undefined' && process.env && process.env.VITE_SITE_URL) ||
  (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_SITE_URL) ||
  'https://www.example.com'
).replace(/\/$/, '')

export const LAST_UPDATED = '2026-12-09'

export const SHOP = {
  name: 'Sheen Lab',
  legalName: 'Sheen Lab Detailing LLP',
  summary:
    'Sheen Lab is a car detailing and modification studio in HSR Layout, Bengaluru. We do paint correction, ceramic and graphene coatings, wraps, lighting, interiors, wheels and exhausts in an enclosed, dust-controlled bay. A 2-year ceramic coating starts at ₹24,999 for a hatchback, including a one-stage polish.',
  street: '1187, 24th Main Road, Sector 2, HSR Layout',
  city: 'Bengaluru',
  region: 'Karnataka',
  postcode: '560102',
  country: 'IN',
  phone: '+91 80 4700 7700',
  phoneDisplay: '080 4700 7700',
  email: 'hello@sheenlab.example',
  geo: { lat: 12.9116, lng: 77.6474 },
}

export const HOURS = [
  { day: 'Monday', short: 'Mo', open: null, close: null },
  { day: 'Tuesday', short: 'Tu', open: '09:30', close: '19:00' },
  { day: 'Wednesday', short: 'We', open: '09:30', close: '19:00' },
  { day: 'Thursday', short: 'Th', open: '09:30', close: '19:00' },
  { day: 'Friday', short: 'Fr', open: '09:30', close: '19:00' },
  { day: 'Saturday', short: 'Sa', open: '09:00', close: '19:00' },
  { day: 'Sunday', short: 'Su', open: '09:00', close: '17:00' },
]

export const SIZES = [
  { id: 'hatch', name: 'Hatchback', factor: 1 },
  { id: 'sedan', name: 'Sedan', factor: 1.2 },
  { id: 'suv', name: 'SUV', factor: 1.4 },
]

export const PACKAGES = [
  {
    id: 'ceramic2',
    name: 'Ceramic, 2 years',
    price: 24999,
    days: 2,
    years: 2,
    layers: 1,
    polish: 'One-stage polish',
    includes: ['Foam wash and iron decontamination', 'Clay bar', 'One-stage machine polish', '1 layer of 9H ceramic', 'Wheel faces and glass coated', 'Infrared cure'],
  },
  {
    id: 'ceramic5',
    name: 'Ceramic, 5 years',
    price: 44999,
    days: 3,
    years: 5,
    layers: 2,
    polish: 'Two-stage paint correction',
    includes: ['Everything in the 2-year package', 'Two-stage paint correction (cut and finish)', '2 layers of 9H ceramic', 'Trims, calipers and exhaust tips coated', 'Free maintenance wash at 6 months'],
  },
  {
    id: 'graphene7',
    name: 'Graphene, 7 years',
    price: 64999,
    days: 4,
    years: 7,
    layers: 3,
    polish: 'Multi-stage paint correction',
    includes: ['Everything in the 5-year package', 'Multi-stage correction to remove up to 90% of swirls', '3 layers of graphene-infused coating', 'Interior leather and fabric protection', 'Yearly inspection and top-up'],
  },
]

export const PROCESS = [
  { title: 'Inspect and measure', text: 'We measure paint thickness on every panel with a gauge, so we know how much can safely be polished.' },
  { title: 'Wash and decontaminate', text: 'Foam pre-wash, two-bucket wash, iron fallout remover and a clay bar to pull out bonded grit.' },
  { title: 'Correct the paint', text: 'Machine polishing in one or more stages removes swirls and light scratches under inspection lights.' },
  { title: 'Panel wipe', text: 'An alcohol wipe strips polishing oils so the coating bonds straight to clean paint.' },
  { title: 'Coat and level', text: 'The coating is applied one panel at a time, levelled by hand and checked for high spots.' },
  { title: 'Cure and inspect', text: 'Infrared lamps cure each layer; the car stays indoors overnight before a final inspection with you.' },
]

export const FAQ = [
  {
    q: 'How much does ceramic coating cost in Bengaluru at Sheen Lab?',
    a: 'A 2-year ceramic coating costs ₹24,999 for a hatchback, ₹29,999 for a sedan and ₹34,999 for an SUV. 5-year ceramic starts at ₹44,999 and 7-year graphene at ₹64,999 for a hatchback.',
  },
  {
    q: 'How long does ceramic coating take?',
    a: 'Two to four days, depending on the package. Most of the time goes into paint correction, and the car stays in overnight so the coating can cure.',
  },
  {
    q: 'Is ceramic coating worth it for a new car?',
    a: 'Usually, yes. New cars often have swirl marks from the dealer wash. Coating early protects the paint from bird droppings, tree sap and UV, and makes washing much easier.',
  },
  {
    q: 'Does ceramic coating stop scratches?',
    a: 'No coating makes paint scratch-proof. It resists fine wash marring and chemical etching better than bare clear coat, but stone chips and key scratches still need paint protection film.',
  },
  {
    q: 'How do I wash a ceramic-coated car?',
    a: 'Use a pH-neutral shampoo and the two-bucket method, dry with a microfibre towel, and avoid automatic brush car washes. Wait 7 days after coating before the first wash.',
  },
  {
    q: 'What is the difference between ceramic and graphene coating?',
    a: 'Both are silica-based. Graphene coatings add carbon to the mix, which tends to reduce water spotting and slightly improves slickness. Ours also comes with more layers and a longer warranty.',
  },
  {
    q: 'Where is Sheen Lab and when is it open?',
    a: '1187, 24th Main Road, Sector 2, HSR Layout, Bengaluru 560102. Open Tuesday to Friday 9:30 am to 7 pm, Saturday 9 am to 7 pm, Sunday 9 am to 5 pm. Closed on Mondays.',
  },
]

export const priceFor = (base, size) => {
  const f = SIZES.find((s) => s.id === size)?.factor ?? 1
  return Math.round((base * f) / 1000) * 1000 - 1
}
export const inr = (n) => `₹${n.toLocaleString('en-IN')}`
