import { places } from "../data/places"

// One place's text. In the 3D book it is a loose leaf beside the scene; in the plain
// edition it is a page under its illustration.
const Leaf = ({ index, book, folded, onFold, route, children }) => {
    const place = places[index]
    const previous = places[index - 1]
    const next = places[index + 1]
    const here = route.index === index
    return (
        <section id={place.hash} data-leaf className="leaf" data-folded={folded} hidden={book && !here}>
            <img className="leaf__plate" src={place.plate} alt={place.alt} width="1600" height="900" loading={index ? "lazy" : "eager"} decoding="async" />
            <button
                type="button"
                className="leaf__fold"
                aria-expanded={!folded}
                aria-controls={`${place.hash}-text`}
                onClick={() => onFold(!folded)}
            >
                {folded ? "Read this page" : "Fold away"}
            </button>
            <div className="leaf__paper" id={`${place.hash}-text`} inert={book && folded}>
                <div className="leaf__scroll" data-scroll>
                    {children}
                </div>
                <nav className="leaf__folio" aria-label="Turn the page">
                    {previous ? <a href={`#${previous.hash}`} rel="prev"><span aria-hidden="true">←</span> {previous.nav}</a> : <a href="#">Close the book</a>}
                    <span aria-hidden="true" className="font-blackletter text-lg text-oxblood-600">{place.numeral}</span>
                    {next ? <a href={`#${next.hash}`} rel="next">{next.nav} <span aria-hidden="true">→</span></a> : <a href="#">Close the book</a>}
                </nav>
            </div>
        </section>
    )
}

export default Leaf
