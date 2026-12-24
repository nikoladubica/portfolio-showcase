import { trades } from "../data/places"
import SectionHead from "./section-head"

const Skills = () => (
    <>
        <SectionHead heading="A Catalogue of Skills" description="Three disciplines, hung in careful balance." />
        <div className="trades">
            {trades.map((trade) => (
                <section key={trade.slug} id={`skills/${trade.slug}`} className="trade">
                    <h3 className="font-display font-semibold text-xl leading-none" data-heading tabIndex={-1}>
                        <a className="trade__link" href={`#skills/${trade.slug}`}>{trade.title}</a>
                    </h3>
                    <p className="font-serif italic text-ink-600 mt-1 mb-3">{trade.clead}</p>
                    <img className="plate plate--low" src={trade.img} alt="" width="600" height="260" loading="lazy" decoding="async" />
                    <ul className="trade__items">
                        {trade.items.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                </section>
            ))}
        </div>
    </>
)

export default Skills
