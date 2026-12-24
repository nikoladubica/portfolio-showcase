import { setEdition, useHasWebgl } from "../edition"
import Menu from "./menu"

// The shop's name board. In the plain edition the shopfront carries the name and menu,
// and this bar only follows once that has scrolled away.
const Masthead = ({ route, book, onLeave }) => {
    const webgl = useHasWebgl()
    return (
        <header className="masthead">
            <a className="masthead__name" href="#top">Nikola Čučuković</a>
            <Menu label="Places in the book" current={book ? route.index : undefined} />
            {book && <button type="button" className="masthead__edition" onClick={onLeave}>Plain edition</button>}
            {!book && webgl && <button type="button" className="masthead__edition" onClick={() => setEdition("book")}>Open the 3D book</button>}
        </header>
    )
}

export default Masthead
