import { repos } from "../data/places"
import Icon from "./icon"
import SectionHead from "./section-head"
import Tags from "./tags"

const OpenSource = ({ book }) => (
    <>
        <SectionHead heading="Public repositories" description="Smaller tools and experiments, kept in the open on GitHub." />
        <ul className="cards">
            {repos.map((repo) => (
                <li key={repo.slug} id={`open-source/${repo.slug}`} className="card card--repo sheet">
                    <div className="card__in">
                        <h3 className="card__title" data-heading tabIndex={-1}>{repo.name}</h3>
                        {book && <p className="card__when">Carried by <a href={`#open-source/${repo.slug}`} aria-label={`Look at ${repo.ship}, which carries ${repo.name}`}>{repo.ship}</a></p>}
                        <p className="card__say">{repo.description}</p>
                        <Tags items={repo.tags} />
                        <p className="card__end"><a className="card__go" href={repo.url} target="_blank" rel="noreferrer" aria-label={`View on GitHub: ${repo.name}`}>View on GitHub <Icon name="out" /></a></p>
                    </div>
                </li>
            ))}
        </ul>
    </>
)

export default OpenSource
