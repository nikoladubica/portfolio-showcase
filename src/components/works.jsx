import { works } from "../data/places"
import { bridge } from "../edition"
import Icon from "./icon"
import SectionHead from "./section-head"
import Tags from "./tags"

const point = (slug) => ({
    onMouseEnter: () => bridge.world?.point(slug),
    onMouseLeave: () => bridge.world?.point(null),
    onFocus: () => bridge.world?.point(slug),
    onBlur: () => bridge.world?.point(null),
})

const years = (project) => project.no.replace(/^No\. \d+ · /, "").replace(" - ", " to ")

const Work = ({ project, following, book, hidden }) => (
    <article id={`works/${project.slug}`} className="work" hidden={hidden}>
        {book && <a className="work__back" href="#works"><Icon name="left" /> The whole village</a>}
        <div className="card sheet">
            <div className="card__shot"><img src={project.image} alt={`Screenshot of ${project.name}`} width="720" height="334" loading="lazy" decoding="async" /></div>
            <div className="card__in">
                <h3 className="card__title" data-heading tabIndex={-1}>{project.name}</h3>
                <p className="card__when">{years(project)}{book && `, at ${project.house}`}</p>
                <p className="card__say">{project.description}</p>
                <Tags items={project.tags} />
                <p className="card__end"><a className="card__go" href={project.url} target="_blank" rel="noreferrer" aria-label={`Visit live: ${project.name}`}>Visit live <Icon name="out" /></a></p>
            </div>
        </div>
        {book && <a className="work__next" href={`#works/${following.slug}`}>Next door: {following.name} <Icon name="right" /></a>}
    </article>
)

const Works = ({ book, focus }) => {
    const chosen = works.some((w) => w.slug === focus) ? focus : null
    return (
        <>
            <div hidden={book && Boolean(chosen)}>
                <SectionHead heading="Projects" description="Recent front-end engagements, each shipped to production." />
                {book && (
                    <ol className="directory">
                        {works.map((project) => (
                            <li key={project.slug}>
                                <a className="sheet" href={`#works/${project.slug}`} {...point(project.slug)}>
                                    <img src={project.image} alt="" width="720" height="334" decoding="async" />
                                    <span className="directory__name">{project.name}</span>
                                    <span className="directory__where">{years(project)}, {project.house}</span>
                                </a>
                            </li>
                        ))}
                    </ol>
                )}
            </div>
            <div className="cards">
                {works.map((project, i) => (
                    <Work key={project.slug} project={project} following={works[(i + 1) % works.length]} book={book} hidden={book && project.slug !== chosen} />
                ))}
            </div>
        </>
    )
}

export default Works
