import { works } from "../data/places"
import { bridge } from "../edition"
import SectionHead from "./section-head"
import Tags from "./tags"

const point = (slug) => ({
    onMouseEnter: () => bridge.world?.point(slug),
    onMouseLeave: () => bridge.world?.point(null),
    onFocus: () => bridge.world?.point(slug),
    onBlur: () => bridge.world?.point(null),
})

const Work = ({ project, following, hidden }) => (
    <article id={`works/${project.slug}`} className="work" hidden={hidden}>
        <a className="work__back" href="#works"><span aria-hidden="true">←</span> The whole village</a>
        <h3 className="font-display font-semibold text-2xl leading-none text-ink-900" data-heading tabIndex={-1}>{project.name}</h3>
        <p className="font-serif italic text-ink-600 mt-2 mb-4">{project.no.replace(/^No\. \d+ · /, "")}, at {project.house}</p>
        <img className="plate" src={project.image} alt={`Screenshot of ${project.name}`} width="900" height="450" loading="lazy" decoding="async" />
        <p className="my-4">{project.description}</p>
        <Tags items={project.tags} />
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 mt-5">
            <a className="btn btn--solid" href={project.url} target="_blank" rel="noreferrer" aria-label={`Visit ${project.name}`}>Visit live <span aria-hidden="true">↗</span></a>
            <a className="work__next" href={`#works/${following.slug}`}>Next door: {following.name}</a>
        </div>
    </article>
)

const Works = ({ book, focus }) => {
    const chosen = works.some((w) => w.slug === focus) ? focus : null
    return (
        <>
            <div hidden={book && Boolean(chosen)}>
                <SectionHead heading="Projects & Commissions" description="A register of recent front-end engagements - each shipped to production." />
                <ol className="directory">
                    {works.map((project) => (
                        <li key={project.slug}>
                            <a href={`#works/${project.slug}`} {...point(project.slug)}>
                                <span className="font-display font-semibold text-lg leading-tight">{project.name}</span>
                                <span className="text-sm text-ink-600">{project.no.replace(/^No\. \d+ · /, "")}</span>
                                <span className="directory__where">{project.house}</span>
                            </a>
                        </li>
                    ))}
                </ol>
            </div>
            <div className="works">
                {works.map((project, i) => (
                    <Work key={project.slug} project={project} following={works[(i + 1) % works.length]} hidden={book && project.slug !== chosen} />
                ))}
            </div>
        </>
    )
}

export default Works
