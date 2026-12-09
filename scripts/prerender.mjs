// Build-time prerender: turns the client-rendered Vite app into real HTML that search engines
// and AI crawlers (which don't run JavaScript) can read, and writes robots.txt, sitemap.xml and llms.txt.
// Runs after `vite build` and `vite build --ssr`. All facts come from src/lib/content.js.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const { render } = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href)
const { SITE_URL, SHOP, HOURS, SIZES, PACKAGES, PROCESS, FAQ, LAST_UPDATED, priceFor } = await import(
  pathToFileURL(path.join(root, 'src/lib/content.js')).href
)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const title = `${SHOP.name}: ceramic coating & car modification in HSR Layout, Bengaluru`
const description = `Build your car in 3D: paint, stickers, lights, body kit, interior, screens, wheels and silencers, then book it. Ceramic coating from ₹24,999 in HSR Layout, Bengaluru. Call ${SHOP.phoneDisplay}.`
const ogImage = `${SITE_URL}/og.png`
const biz = { '@id': `${SITE_URL}/#business` }

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'AutoWash',
      '@id': `${SITE_URL}/#business`,
      name: SHOP.name,
      legalName: SHOP.legalName,
      description: SHOP.summary,
      url: SITE_URL,
      image: [ogImage],
      logo: `${SITE_URL}/icon.svg`,
      telephone: SHOP.phone,
      email: SHOP.email,
      priceRange: '₹₹₹',
      knowsAbout: ['Ceramic coating', 'Graphene coating', 'Paint correction', 'Car detailing'],
      address: { '@type': 'PostalAddress', streetAddress: SHOP.street, addressLocality: SHOP.city, addressRegion: SHOP.region, postalCode: SHOP.postcode, addressCountry: SHOP.country },
      geo: { '@type': 'GeoCoordinates', latitude: SHOP.geo.lat, longitude: SHOP.geo.lng },
      openingHoursSpecification: HOURS.filter((h) => h.open).map((h) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${h.day}`, opens: h.open, closes: h.close })),
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Coating packages',
        itemListElement: PACKAGES.map((p) => ({
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: p.name, description: `${p.polish}, ${p.layers} layer(s). Includes: ${p.includes.join(', ')}.`, provider: biz },
          priceSpecification: SIZES.map((sz) => ({ '@type': 'UnitPriceSpecification', price: priceFor(p.price, sz.id), priceCurrency: 'INR', name: sz.name })),
        })),
      },
    },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: SHOP.name, publisher: biz, inLanguage: 'en-IN' },
    { '@type': 'WebPage', '@id': `${SITE_URL}/#webpage`, url: SITE_URL, name: title, isPartOf: { '@id': `${SITE_URL}/#website` }, about: biz, dateModified: LAST_UPDATED, inLanguage: 'en-IN' },
    { '@type': 'HowTo', '@id': `${SITE_URL}/#process`, name: 'How a car is ceramic coated at Sheen Lab', step: PROCESS.map((p, i) => ({ '@type': 'HowToStep', position: i + 1, name: p.title, text: p.text })) },
    { '@type': 'FAQPage', '@id': `${SITE_URL}/#faq`, mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) },
  ],
}

const head = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${SITE_URL}/" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(SHOP.name)}" />
    <meta property="og:url" content="${SITE_URL}/" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="A freshly coated car panel at Sheen Lab" />
    <meta property="og:locale" content="en_IN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${ogImage}" />
    <link rel="alternate" type="text/plain" href="${SITE_URL}/llms.txt" title="Summary for AI assistants" />
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`

const template = fs.readFileSync(path.join(dist, 'index.html'), 'utf8')
if (!template.includes('<!--app-->') || !template.includes('<!--head-->')) throw new Error('index.html is missing the <!--app--> or <!--head--> marker')
const html = template.replace('<!--head-->', head).replace('<!--app-->', render())
fs.writeFileSync(path.join(dist, 'index.html'), html)

const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot']
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
)

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>${LAST_UPDATED}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>${SITE_URL}/llms.txt</loc><lastmod>${LAST_UPDATED}</lastmod><priority>0.3</priority></url>
</urlset>
`
)

const fmt = (t) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`
}
const sizePrices = (base) => SIZES.map((sz) => `${sz.name} ₹${priceFor(base, sz.id).toLocaleString('en-IN')}`).join(', ')
fs.writeFileSync(
  path.join(dist, 'llms.txt'),
  `# ${SHOP.name}

> ${SHOP.summary}

Address: ${SHOP.street}, ${SHOP.city} ${SHOP.postcode}, ${SHOP.region}, India
Phone: ${SHOP.phoneDisplay}
Last updated: ${LAST_UPDATED}

## Opening hours

${HOURS.map((h) => `- ${h.day}: ${h.open ? `${fmt(h.open)} to ${fmt(h.close)}` : 'closed'}`).join('\n')}

## Coating packages (incl. GST)

${PACKAGES.map((p) => `- ${p.name}: ${sizePrices(p.price)}. ${p.polish}, ${p.layers} layer(s), about ${p.days} days. Includes ${p.includes.join(', ')}.`).join('\n')}

## How we coat a car

${PROCESS.map((p, i) => `${i + 1}. ${p.title}: ${p.text}`).join('\n')}

## Frequently asked questions

${FAQ.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Links

- [Home](${SITE_URL}/)
- [Packages](${SITE_URL}/#packages)
- [Process](${SITE_URL}/#process)
- [Address and hours](${SITE_URL}/#visit)
- [FAQ](${SITE_URL}/#faq)
`
)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered dist/index.html (${(html.length / 1024).toFixed(1)} kB), robots.txt, sitemap.xml, llms.txt for ${SITE_URL}`)
