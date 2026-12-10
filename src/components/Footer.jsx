import { SHOP, LAST_UPDATED } from '../lib/content'

export default function Footer() {
  const date = new Date(LAST_UPDATED).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <footer className="footer">
      <p className="footer__mark">Sheen Lab</p>
      <p>
        {SHOP.legalName}, {SHOP.street}, {SHOP.city}. Write to <a href={`mailto:${SHOP.email}`}>{SHOP.email}</a>
      </p>
      <p>
        Page last updated <time dateTime={LAST_UPDATED}>{date}</time>. Prices in the build studio are estimates.
      </p>
      <p className="footer__credit">
        3D car: “Car Concept” from the Khronos glTF Sample Assets, after a public-domain model by Unity Fan,{' '}
        <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener">CC BY 4.0</a>. Logos removed. Ferrari 458 by vicent091036, CC BY 4.0, via the three.js examples.
      </p>
    </footer>
  )
}
