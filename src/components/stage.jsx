import { useEffect, useRef, useState } from "react"
import { curiosities, hashFor, repos, trades, works, worldIds } from "../data/places"
import { bridge } from "../edition"

const SIGNS = {
    village: works.map((w) => ({ id: w.slug, label: w.name })),
    guildhall: trades.map((t) => ({ id: t.slug, label: t.title })),
    harbour: [...repos.map((r) => ({ id: r.slug, label: r.name })), { id: "ledger", label: "A year in windows" }],
}

const FOUND = "curiosities"
const readFound = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(FOUND) || "[]")
        return curiosities.map((c) => c.id).filter((id) => saved.includes(id))
    } catch {
        return []
    }
}

// The space not covered by the masthead or the open leaf, where the scene is composed.
const clearing = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    const top = Math.round(document.querySelector(".masthead")?.getBoundingClientRect().bottom || 0)
    const paper = [...document.querySelectorAll("[data-leaf]:not([hidden])")]
        .filter((leaf) => leaf.dataset.folded !== "true")
        .map((leaf) => leaf.querySelector(".leaf__paper"))[0]
    const cover = document.querySelector(".cover")
    if (cover) return { x: 0, y: top, w, h: h - top - cover.offsetHeight }
    if (!paper) return { x: 0, y: top, w, h: h - top - 24 }
    // offset* ignores the entrance animation's transform
    const left = paper.offsetParent.offsetLeft + paper.offsetLeft
    const upper = paper.offsetParent.offsetTop + paper.offsetTop
    return left > 80 ? { x: 0, y: top, w: left, h: h - top - 16 } : { x: 0, y: top, w, h: upper - top }
}

const Stage = ({ route, folded, weeks, onReady, onFail }) => {
    const stage = useRef(null)
    const canvas = useRef(null)
    const world = useRef(null)
    const marks = useRef(new Map())
    const latest = useRef({ route, weeks, onReady, onFail })
    const [found, setFound] = useState(readFound)
    const [note, setNote] = useState(null)
    const [moved, setMoved] = useState(false)

    useEffect(() => {
        latest.current = { route, weeks, onReady, onFail }
    })

    // Build the world once. three.js arrives here, in its own chunk.
    useEffect(() => {
        let gone = false
        let made = null
        const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        const small = Math.min(window.innerWidth, window.innerHeight) < 620 || window.matchMedia("(pointer: coarse)").matches
        const fit = () => {
            made?.resize(window.innerWidth, window.innerHeight)
            made?.setFree(clearing())
        }
        import("../world/world")
            .then(({ createWorld }) => (gone ? null : createWorld({
                canvas: canvas.current,
                ids: worldIds,
                small,
                calm,
                onPick: (id) => { window.location.hash = hashFor(latest.current.route.place, id) },
                onLost: () => latest.current.onFail(),
            })))
            .then((w) => {
                if (!w) return
                if (gone) {
                    w.dispose()
                    return
                }
                made = w
                world.current = w
                bridge.world = w
                for (const [id, el] of marks.current) w.mark(id, el)
                w.setLedger(latest.current.weeks)
                fit()
                w.start(latest.current.route.place, latest.current.route.focus)
                window.addEventListener("resize", fit)
                latest.current.onReady()
            })
            .catch((error) => {
                console.error(error)
                if (!gone) latest.current.onFail()
            })
        return () => {
            gone = true
            window.removeEventListener("resize", fit)
            world.current = null
            bridge.world = null
            made?.dispose()
        }
    }, [])

    useEffect(() => {
        world.current?.setFree(clearing())
        world.current?.go(route.place, route.focus)
    }, [route.place, route.focus])

    useEffect(() => { world.current?.setFree(clearing()) }, [folded])
    useEffect(() => { world.current?.setLedger(weeks) }, [weeks])

    // Drag to look, pinch or wheel to lean in, tap to choose.
    useEffect(() => {
        const el = stage.current
        const held = new Map()
        let travel = 0
        let spread = 0
        const gap = () => {
            const [a, b] = [...held.values()]
            return Math.hypot(a.x - b.x, a.y - b.y)
        }
        const report = (e, inside) => world.current?.pointer(e.clientX / window.innerWidth, e.clientY / window.innerHeight, inside)
        const down = (e) => {
            if (held.size === 0) travel = 0
            held.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (held.size === 2) spread = gap()
            report(e, true)
        }
        const move = (e) => {
            const from = held.get(e.pointerId)
            if (!from) {
                if (e.pointerType === "mouse") report(e, el.contains(e.target))
                return
            }
            const dx = e.clientX - from.x
            const dy = e.clientY - from.y
            travel += Math.abs(dx) + Math.abs(dy)
            held.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (held.size === 2) {
                const now = gap()
                if (spread) world.current?.zoom(spread / now)
                spread = now
            } else if (travel > 6) {
                world.current?.turn(-dx * 0.0036, dy * 0.0026)
                setMoved(true)
            }
        }
        const up = (e) => {
            if (!held.delete(e.pointerId)) return
            if (travel <= 6 && e.type === "pointerup" && e.target === canvas.current) {
                report(e, true)
                world.current?.press()
            }
            if (e.pointerType !== "mouse") report(e, false)
        }
        const wheel = (e) => {
            e.preventDefault()
            world.current?.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022))
        }
        // a drag that ends on a sign must not also follow it
        const click = (e) => {
            if (travel > 6 && e.detail !== 0) {
                e.preventDefault()
                e.stopPropagation()
            }
        }
        el.addEventListener("pointerdown", down)
        window.addEventListener("pointermove", move)
        window.addEventListener("pointerup", up)
        window.addEventListener("pointercancel", up)
        el.addEventListener("wheel", wheel, { passive: false })
        el.addEventListener("click", click, true)
        return () => {
            el.removeEventListener("pointerdown", down)
            window.removeEventListener("pointermove", move)
            window.removeEventListener("pointerup", up)
            window.removeEventListener("pointercancel", up)
            el.removeEventListener("wheel", wheel)
            el.removeEventListener("click", click, true)
        }
    }, [])

    const onKeyDown = (e) => {
        if (e.target !== e.currentTarget) return
        const act = {
            ArrowLeft: () => world.current?.turn(-0.12, 0),
            ArrowRight: () => world.current?.turn(0.12, 0),
            ArrowUp: () => world.current?.turn(0, 0.08),
            ArrowDown: () => world.current?.turn(0, -0.08),
            "+": () => world.current?.zoom(0.88),
            "=": () => world.current?.zoom(0.88),
            "-": () => world.current?.zoom(1.14),
        }[e.key]
        if (!act) return
        e.preventDefault()
        act()
        setMoved(true)
    }

    const mark = (id) => (el) => {
        if (el) marks.current.set(id, el)
        else marks.current.delete(id)
        world.current?.mark(id, el)
    }

    const markBell = (el) => mark("counter-bell")(el)

    const discover = (curio) => {
        world.current?.act(curio.id)
        setNote({ place: route.place, text: curio.note })
        if (found.includes(curio.id)) return
        const next = [...found, curio.id]
        setFound(next)
        if (next.length === curiosities.length) setNote({ place: route.place, text: `${curio.note} That was the last of the seven. You read closely.` })
        try {
            localStorage.setItem(FOUND, JSON.stringify(next))
        } catch {
            // not remembered between visits, still counted now
        }
    }

    useEffect(() => {
        if (!note) return
        const t = setTimeout(() => setNote(null), 6500)
        return () => clearTimeout(t)
    }, [note])

    const cover = route.place === "cover"
    const said = note?.place === route.place
    return (
        <div
            ref={stage}
            className="stage"
            role="group"
            tabIndex={0}
            aria-label="The pop-up scene. Arrow keys look around, plus and minus lean in and out."
            onKeyDown={onKeyDown}
        >
            <canvas ref={canvas} className="stage__canvas" aria-hidden="true"></canvas>

            {Object.entries(SIGNS).flatMap(([place, signs]) => (place !== route.place ? [] : signs.map(({ id, label }) => (
                <div key={id} ref={mark(id)} className="mark" data-on="false">
                    <a
                        className="sign"
                        href={hashFor(place, id)}
                        aria-current={route.focus === id ? "true" : undefined}
                        data-quiet={Boolean(route.focus)}
                        onMouseEnter={() => world.current?.point(id)}
                        onMouseLeave={() => world.current?.point(null)}
                        onFocus={() => world.current?.point(id)}
                        onBlur={() => world.current?.point(null)}
                    >
                        {label}
                    </a>
                </div>
            ))))}

            {curiosities.filter((c) => c.place === route.place).map((c) => (
                <div key={c.id} ref={mark(c.id)} className="mark" data-on="false">
                    <button type="button" className="curio" data-found={found.includes(c.id)} aria-label={c.label} onClick={() => discover(c)}></button>
                </div>
            ))}

            {cover ? (
                <div className="cover">
                    <h2 className="sr-only" data-heading tabIndex={-1}>The closed book</h2>
                    <a className="btn btn--solid btn--large" href="#top">Open the book</a>
                    <p className="flex flex-wrap justify-center gap-x-5 gap-y-1">
                        <a className="text-link" href="#works">Straight to the projects</a>
                        <a className="text-link" href="#contact">Send a message</a>
                    </p>
                </div>
            ) : (
                <div className="margin-notes" data-folded={folded}>
                    {!moved && <p className="hint">Drag to look around, <span className="max-[820px]:hidden">scroll</span><span className="min-[821px]:hidden">pinch</span> to lean in</p>}
                    {(found.length > 0) && <p className="hint">{found.length} of {curiosities.length} curiosities found</p>}
                </div>
            )}
            {/* The canvas takes the clicks on the bell itself; this is the way in for keyboards. */}
            <div ref={markBell} className="mark" data-on="false">
                <button type="button" className="ringer" aria-label="Ring the counter bell" onClick={() => world.current?.ring()}></button>
            </div>

            <p className="whisper" role="status" data-on={said}>{said ? note.text : ""}</p>
        </div>
    )
}

export default Stage
