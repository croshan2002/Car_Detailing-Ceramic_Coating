# Sheen Lab: car detailing and ceramic coating site (Day 15)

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

- **Wipe the panel**: a close-up of a dusty car door under studio lights. Drag across it with a mouse or finger and the grime comes off, showing glossy coated paint that mirrors the hex LED ceiling and strip lights.
  - A meter tracks how much is clean.
  - **Wipe it for me** runs a cloth pass across the panel.
  - At 70% the rest of the dirt fades away and the camera pulls back to show the whole car.
- **Rinse it**: water beads form on the coated paint and roll down the door. The camera moves back in so you can see them.
- **Make it dirty again** resets the mask.
- **Coating packages** (2-year ceramic, 5-year ceramic, 7-year graphene) with prices for hatchback, sedan and SUV.
- **How we coat a car**: six steps.
- Address, map link, opening hours with "open now", FAQ and footer.
- **Dark/light theme**: a dark studio or a white studio. The car paint follows the theme.
- If WebGL fails, the page still works without the 3D car.

## Techniques new on this day

| Technique | Where |
| --- | --- |
| GPU paint mask: pointer UVs stamp a soft brush into a `WebGLRenderTarget` with max blending, interpolated along the stroke | `useMask` in `src/three/Scene.jsx` |
| Dirt shader injected into `MeshPhysicalMaterial` (`onBeforeCompile`): fbm grime, streaks and spots that also raise roughness and remove clearcoat where the mask is empty | `usePaint` |
| Car side as one curved high-res plane cut out by a 2D canvas silhouette (body, glass, wheel arches), with glass kept out of the mask | `drawSide` |
| CPU coverage grid that mirrors the brush for the "% clean" meter | `CarSide` |
| Hex-ring and strip `Lightformer` studio for reflections; instanced water beads | `Studio`, `Beads` |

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
