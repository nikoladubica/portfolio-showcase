import { trades } from "../data/places"
import SectionHead from "./section-head"
import Tags from "./tags"

const Skills = ({ book }) => (
    <>
        <SectionHead heading="Skills" />
        <div className="cards">
            {trades.map((trade) => (
                <article key={trade.slug} id={`skills/${trade.slug}`} className="card card--skill">
                    <div className="card__shot"><img src={trade.img} alt="" data-trade={trade.slug} width="800" height="600" loading="lazy" decoding="async" /></div>
                    <div className="card__in">
                        <h3 className="card__title" data-heading tabIndex={-1}>
                            {book ? <a href={`#skills/${trade.slug}`}>{trade.title}</a> : trade.title}
                        </h3>
                        <p className="card__when">{trade.clead}</p>
                        <Tags items={trade.items} />
                    </div>
                </article>
            ))}
        </div>
    </>
)

export default Skills
