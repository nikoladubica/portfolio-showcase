// The map of the book: one entry per spread, in reading order. `hash` is the public
// address of the place; `world` is the name of its spread in src/world/places.
import { openSourceProjects, projects, skills } from "./projects"

export const slug = (text) => text.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

export const places = [
    { hash: "top", world: "parliament", nav: "About", numeral: "I", plate: "/img/plates/parliament.webp", alt: "A pop-up parliament with a red dome and lit windows, half lost in morning fog above a river" },
    { hash: "works", world: "village", nav: "Projects", numeral: "II", plate: "/img/plates/village.webp", alt: "A pop-up autumn village of honey-coloured stone houses, a church, a mill and a bridge" },
    { hash: "skills", world: "guildhall", nav: "Skills", numeral: "III", plate: "/img/plates/guildhall.webp", alt: "A pop-up guildhall with three open rooms, turning gears and a water wheel" },
    { hash: "open-source", world: "harbour", nav: "Open Source", numeral: "IV", plate: "/img/plates/harbour.webp", alt: "A pop-up harbour at dusk with three ships and a terrace full of lit windows" },
    { hash: "contact", world: "posthouse", nav: "Contact", numeral: "V", plate: "/img/plates/posthouse.webp", alt: "A pop-up post house under a full moon, with a mail coach and a large sealed letter" },
]

// Which building each project lives in, in the order of projects.js
const HOUSES = ["the tiltyard", "the manor", "the coaching inn", "the church", "the painters' house", "the omnibus halt"]

export const works = projects.map((project, i) => ({ ...project, slug: slug(project.name), house: HOUSES[i] }))
export const trades = skills.map((skill) => ({ ...skill, slug: slug(skill.title) }))
const SHIPS = ["the cutter", "the ferry", "the barque"]
export const repos = openSourceProjects.map((repo, i) => ({ ...repo, slug: slug(repo.name), ship: SHIPS[i] }))

// Ids the 3D world gives its touchable buildings, rooms and ships
export const worldIds = {
    village: works.map((w) => w.slug),
    guildhall: trades.map((t) => t.slug),
    harbour: repos.map((r) => r.slug),
}

// "#works/zr-bus" -> { place: "village", focus: "zr-bus" }. No hash is the closed book.
export const readRoute = (hash) => {
    const [head, focus = null] = decodeURIComponent(hash.replace(/^#/, "")).split("/")
    if (!head) return { place: "cover", focus: null, index: -1 }
    if (head === "ledger") return { place: "harbour", focus: "ledger", index: 3 }
    const index = Math.max(0, places.findIndex((p) => p.hash === head))
    const place = places[index].world
    const known = worldIds[place]?.includes(focus)
    return { place, focus: known ? focus : null, index }
}

export const hashFor = (world, id) => (id === "ledger" ? "#ledger" : `#${places.find((p) => p.world === world).hash}/${id}`)

// Small things that are not needed to read the book.
export const curiosities = [
    { id: "stranger", place: "parliament", label: "Look closer at someone under an umbrella", note: "Some views ask you to stand still. The fog does the rest." },
    { id: "steamer", place: "parliament", label: "Look closer at the steamer", note: "The steamer lets off its smoke. Nobody on board is in a hurry." },
    { id: "bell", place: "village", label: "Ring the church bell", note: "One ring, and every bird in the parish has somewhere else to be." },
    { id: "fox", place: "village", label: "Look closer behind the trees", note: "You were not supposed to see the fox." },
    { id: "cat", place: "guildhall", label: "Look closer at the middle roof", note: "The cat owns the middle roof. The guild has stopped arguing." },
    { id: "lighthouse", place: "harbour", label: "Turn up the lighthouse lamp", note: "For a moment, every window in the harbour is lit." },
    { id: "owl", place: "posthouse", label: "Look closer at the bare oak", note: "The owl has read the whole book. It will not tell you how it ends." },
]
