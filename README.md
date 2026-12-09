# Sheen Lab: car detailing, coating and modification studio

A page for a fictional detailing studio in HSR Layout, Bengaluru, built with Vite + React, React Three Fiber, Motion, GSAP + Lenis. The page is prerendered at build time, so search engines and AI crawlers read the full text without running JavaScript.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ = prerendered index.html + robots.txt + sitemap.xml + llms.txt
npm run preview
```

Set your real domain before a production build:

```bash
VITE_SITE_URL=https://your-domain.com npm run build
```

## What's on the page

- **Build studio (3D car configurator)** on a reflective showroom floor, with camera presets (Front, Side, Rear, Top, Inside), open-able scissor doors, turntable and a **Rev engine** button.
  - **Paint**: 10 colours plus a custom colour picker; gloss, metallic flake, pearl (colour shift), satin and matte finishes; ceramic coating levels that change how sharp the reflections are; roof/trim in body colour, gloss black, carbon fibre or dark chrome.
  - **Stickers**: twin racing stripes, side sweep livery, race-number roundel (your number), your own text, flame bonnet graphic, any colour. Projected onto the real body panels as decals, so they wrap the curves and move with the doors.
  - **Lights**: headlights on/off and bulb colour (with beams on the floor), underglow in any colour, roof LED light bar, smoked tail lights.
  - **Fittings**: carbon rear wing, front splitter, rear diffuser, roof rack, window film (clear to limo), suspension drop.
  - **Interior**: upholstery colour, ambient lighting in any colour, floor mats.
  - **LED screen**: animated 12.3" touchscreen (navigation, music, drive stats) and a scrolling rear LED message board with your text.
  - **Tyres & wheels**: rim finish (incl. chrome and bronze), 18/19/20" sizes, street / red line / white wall / semi-slick tyres, caliper colour.
  - **Silencer**: stock, dual chrome, quad carbon or burnt-titanium tips; Rev plays a synthesised sound for each (Web Audio, no files) with exhaust pops and flames on the louder setups.
  - A live **build sheet** prices every option and sends the build to WhatsApp.
- **Coating packages** (2-year ceramic, 5-year ceramic, 7-year graphene) with prices for hatchback, sedan and SUV.
- **How we coat a car**: six steps.
- Address, map link, opening hours with "open now", FAQ and footer.
- **Dark/light theme** (dark showroom by default). Type is Geist and Geist Mono.
- If WebGL fails, the page still works without the 3D car.

## 3D model

`public/models/concept-car.glb` is "Car Concept" from the [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) (CC BY 4.0, after a public-domain model by Unity Fan). For this site the Khronos and 3D Commerce logos, licence plate and steering emblem were removed, textures were converted to WebP (max 1024 px) and meshes compressed with meshopt (11.8 MB → 3.3 MB). The credit is in the page footer.

| Where | What |
| --- | --- |
| `src/three/Garage.jsx` | Scene, model preparation (wheel/door pivots, shared materials, surface ray casts), decals, parts, camera rig |
| `src/three/textures.js` | Canvas textures: carbon weave, stickers, screen UI, LED dot-matrix board, underglow |
| `src/lib/garage.js` | Every option and price, line items for the build sheet |
| `src/lib/engine.js` | Synthesised rev sound per silencer |
| `src/components/Studio.jsx` | Configurator UI |

## SEO / AEO / GEO

| Item | Where |
| --- | --- |
| Prerendered HTML (summary, packages with prices, process, hours, FAQ) | `scripts/prerender.mjs` |
| Title, description, canonical, Open Graph, Twitter, OG image | `scripts/prerender.mjs`, `public/og.png` |
| JSON-LD: AutoWash (address, geo, hours, OfferCatalog with prices per car size), WebSite, WebPage, HowTo, FAQPage | `scripts/prerender.mjs` |
| `robots.txt` (AI crawlers allowed), `sitemap.xml`, `/llms.txt` | generated at build |
| Answer-first FAQ, steps as `<ol>`, `<address>`, "last updated" date | components |
| Every fact in one file | `src/lib/content.js` |

Sheen Lab is a fictional business; the address, phone number and prices are demo content.
