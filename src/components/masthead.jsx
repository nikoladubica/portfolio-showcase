import { places } from "../data/places"
import { setEdition, useHasWebgl } from "../edition"

const Masthead = ({ route, book, onLeave }) => {
    const webgl = useHasWebgl()
    return (
        <header className="masthead">
            <a className="masthead__name" href="#top">Nikola Čučuković</a>
            <nav className="ribbons" aria-label="Places in the book">
                {places.map((place, i) => (
                    <a key={place.hash} href={`#${place.hash}`} className="ribbon" aria-current={book && route.index === i ? "page" : undefined}>
                        {place.nav}
                    </a>
                ))}
            </nav>
            {book && <button type="button" className="masthead__edition" onClick={onLeave}>Plain edition</button>}
            {!book && webgl && <button type="button" className="masthead__edition" onClick={() => setEdition("book")}>Open the 3D book</button>}
        </header>
    )
}

export default Masthead
