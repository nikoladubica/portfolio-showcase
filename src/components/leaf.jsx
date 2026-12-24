import { places } from "../data/places"
import Icon from "./icon"

// One place's text. Beside the 3D book it is a panel in the shop's paint; in the plain
// edition it is one section of the page.
const Leaf = ({ index, book, folded, onFold, route, children }) => {
    const place = places[index]
    const previous = places[index - 1]
    const next = places[index + 1]
    const here = route.index === index
    return (
        <section id={place.hash} data-leaf className="leaf" data-folded={folded} hidden={book && !here}>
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
                <div className="cornice-line" aria-hidden="true"></div>
                <div className="leaf__scroll" data-scroll>
                    {children}
                </div>
                {book && (
                    <nav className="leaf__folio" aria-label="Turn the page">
                        {previous ? <a href={`#${previous.hash}`} rel="prev"><Icon name="left" /> {previous.nav}</a> : <a href="#">Close the book</a>}
                        <span aria-hidden="true">{place.numeral}</span>
                        {next ? <a href={`#${next.hash}`} rel="next">{next.nav} <Icon name="right" /></a> : <a href="#">Close the book</a>}
                    </nav>
                )}
            </div>
        </section>
    )
}

export default Leaf
