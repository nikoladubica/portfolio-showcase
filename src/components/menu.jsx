import { places } from "../data/places"

// The row of small arched lights over a shop window. The lit one is where you are.
const Menu = ({ label, current }) => (
    <nav className="menu" aria-label={label}>
        <ul>
            {places.map((place, i) => (
                <li key={place.hash}><a href={`#${place.hash}`} aria-current={current === i ? "page" : undefined}>{place.nav}</a></li>
            ))}
        </ul>
    </nav>
)

export default Menu
