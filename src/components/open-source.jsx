import { repos } from "../data/places"
import SectionHead from "./section-head"
import Tags from "./tags"

const OpenSource = () => (
    <>
        <SectionHead heading="Public Repositories" description="Smaller tools and experiments, kept in the open on GitHub." />
        <ul className="repos">
            {repos.map((repo) => (
                <li key={repo.slug} id={`open-source/${repo.slug}`}>
                    <div className="flex items-baseline justify-between gap-4">
                        <h3 className="font-display font-semibold text-lg" data-heading tabIndex={-1}>{repo.name}</h3>
                        <a className="repos__ship" href={`#open-source/${repo.slug}`} aria-label={`Look at ${repo.ship}, which carries ${repo.name}`}>{repo.ship}</a>
                    </div>
                    <p className="my-2">{repo.description}</p>
                    <Tags items={repo.tags} />
                    <p className="mt-3"><a href={repo.url} target="_blank" rel="noreferrer" aria-label={`View ${repo.name} on GitHub`}>View on GitHub <span aria-hidden="true">↗</span></a></p>
                </li>
            ))}
        </ul>
    </>
)

export default OpenSource
