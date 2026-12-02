import { PACKAGES, PROCESS, SIZES, inr, priceFor } from '../lib/content'

export default function Packages({ size, setSize }) {
  return (
    <>
      <section id="packages" className="band" aria-labelledby="pk-title">
        <div className="band__head">
          <h2 id="pk-title" className="h2">
            Coating packages
          </h2>
          <p className="lede">Prices include paint correction, coating, GST and the warranty card. Pick your car size.</p>
        </div>
        <div className="seg" role="radiogroup" aria-label="Car size">
          {SIZES.map((s) => (
            <label key={s.id} className="seg__opt">
              <input type="radio" name="size" checked={size === s.id} onChange={() => setSize(s.id)} />
              <span>{s.name}</span>
            </label>
          ))}
        </div>
        <div className="packs">
          {PACKAGES.map((p) => (
            <article key={p.id} className={`pack ${p.id === 'ceramic5' ? 'pack--lead' : ''}`}>
              <h3 className="pack__name">{p.name}</h3>
              <p className="pack__price">{inr(priceFor(p.price, size))}</p>
              <p className="pack__meta">
                {p.polish}. {p.layers} {p.layers === 1 ? 'layer' : 'layers'}, about {p.days} days in the studio.
              </p>
              <ul>
                {p.includes.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section id="process" className="band" aria-labelledby="pr-title">
        <div className="band__head">
          <h2 id="pr-title" className="h2">
            How we coat a car
          </h2>
          <p className="lede">Most of a good coating is the work before it. This is what happens in the bay.</p>
        </div>
        <ol className="process">
          {PROCESS.map((s) => (
            <li key={s.title}>
              <h3 className="h3">{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </>
  )
}
