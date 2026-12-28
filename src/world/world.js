// The engine room. Owns the renderer, the weather, the book and the five stages, and
// exposes a small imperative surface that the React layer talks to.
import { LinearSRGBColorSpace, NoToneMapping, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from "three"
import { createAir } from "./materials"
import { WEATHER } from "./palette"
import { createBook } from "./book"
import { BELL, STRIKES, createSurroundings } from "./surroundings"
import { createChime } from "./chime"
import { createCamera } from "./camera"
import { clamp, smooth } from "./random"
import { loadLettering, spreadTexture } from "./textures"
import { SPREADS } from "./places"

const COVER = { target: [4.9, 0.6, 0.1], azimuth: -0.3, tilt: 0.68, w: 15.5, h: 12.6, wPhone: 15 }
const READING = { target: [0, 0.5, 0.2], azimuth: 0, tilt: 0.82, w: 23, h: 14.5, wPhone: 17 }

const breath = () => new Promise((resolve) => setTimeout(resolve, 0))

export const createWorld = async ({ canvas, ids, small = false, calm = false, onProgress = () => {}, onPick = () => {}, onLost = () => {}, onSettled = () => {} }) => {
    const renderer = new WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: "high-performance" })
    renderer.outputColorSpace = LinearSRGBColorSpace
    renderer.toneMapping = NoToneMapping
    const maxRatio = Math.min(window.devicePixelRatio || 1, small ? 1.75 : 2)
    let ratio = maxRatio
    renderer.setPixelRatio(ratio)

    onProgress(0.1)
    await loadLettering()
    onProgress(0.3)

    const scene = new Scene()
    const air = createAir()
    const book = createBook(air, small)
    scene.add(book.root)
    await breath()
    onProgress(0.5)
    const around = createSurroundings(air, small)
    scene.add(around.root)
    const rig = createCamera()
    const chime = createChime()

    // Spreads are cut out the first time they are needed, or in idle moments.
    const built = {}
    let ledger = null
    const order = Object.keys(SPREADS)
    const ensure = (name) => {
        if (built[name]) return built[name]
        const { create, ground } = SPREADS[name]
        const spread = create(air, small, ids[name] || [])
        spread.map = spreadTexture(ground, small ? 1536 : 2048)
        spread.stage.castShadows()
        spread.stage.unfold(0)
        scene.add(spread.stage.root)
        built[name] = spread
        if (ledger) spread.setLedger?.(ledger)
        return spread
    }

    // ---- weather -----------------------------------------------------------------
    const sky = { from: WEATHER.cover, to: WEATHER.cover, t: 1 }
    const applyWeather = (t) => {
        const { from, to } = sky
        const mix = (key, uniform) => uniform.value.copy(from[key]).lerp(to[key], t)
        mix("fog", air.uFog)
        mix("top", air.uTop)
        mix("sun", air.uSun)
        mix("key", air.uKey)
        mix("shade", air.uShade)
        mix("water", air.uWater)
        air.uSunDir.value.copy(from.sunDir).lerp(to.sunDir, t).normalize()
        for (const [key, uniform] of [["sunSize", air.uSunSize], ["density", air.uDensity], ["mist", air.uMist], ["lit", air.uLit], ["stars", air.uStars], ["shop", air.uShop]]) {
            uniform.value = from[key] + (to[key] - from[key]) * t
        }
        around.mood(air.uShop.value)
    }
    applyWeather(1)

    // ---- moving through the book ----------------------------------------------------
    const state = { place: "cover", focus: null, move: null, queued: null, time: 0 }
    const viewFor = (place, focus) => {
        if (place === "cover") return COVER
        const { views } = built[place]
        return views[focus] || views.main
    }

    const begin = (to, focus) => {
        const from = state.place
        const move = { from, to, focus, t: 0, shown: false }
        if (to !== "cover") ensure(to)
        if (from !== "cover" && to !== "cover") {
            const gap = order.indexOf(to) - order.indexOf(from)
            move.dir = Math.sign(gap)
            move.sheets = Math.min(3, Math.abs(gap))
            move.fold = [0, 0.85]
            move.turn = [0.6, 2.0 + (move.sheets - 1) * 0.3]
            move.rise = [move.turn[1] - 0.3, move.turn[1] + 2.3]
            book.prepare(built[from].map, built[to].map, move.dir)
        } else if (from === "cover") {
            move.open = [0.1, 2.5]
            move.rise = [2.1, 4.7]
            book.show(built[to].map)
        } else {
            move.fold = [0, 0.85]
            move.open = [0.7, 2.9]
        }
        move.end = move.rise ? move.rise[1] : move.open[1]
        sky.from = WEATHER[from]
        sky.to = WEATHER[to]
        state.move = move
        state.place = to
        state.focus = focus
        rig.setView(to === "cover" ? COVER : READING, { rate: 2.6 })
    }

    const span = ([a, b], t) => clamp((t - a) / (b - a))

    const finish = (move) => {
        state.move = null
        if (move.from !== "cover") built[move.from].stage.unfold(0)
        if (move.to !== "cover") {
            book.open(1)
            book.show(built[move.to].map)
            built[move.to].stage.unfold(1)
        } else {
            book.open(0)
        }
        sky.t = 1
        applyWeather(1)
        rig.setView(viewFor(state.place, state.focus), { rate: 2.2 })
        onSettled(state.place)
        if (state.queued) {
            const [p, f] = state.queued
            state.queued = null
            go(p, f)
        }
    }

    const advance = (dt) => {
        const move = state.move
        if (!move) return
        move.t += dt * (state.queued ? 2.6 : 1)
        const t = move.t
        if (move.fold && move.from !== "cover") built[move.from].stage.unfold(1 - smooth(move.fold[0], move.fold[1], t))
        if (move.open) {
            const o = span(move.open, t)
            const e = o < 0.5 ? 4 * o * o * o : 1 - Math.pow(-2 * o + 2, 3) / 2
            book.open(move.from === "cover" ? e : 1 - e)
        }
        if (move.turn) book.turn(span(move.turn, t), move.dir, move.sheets)
        if (move.rise) {
            const r = span(move.rise, t)
            if (r > 0 && move.turn) book.show(built[move.to].map)
            if (r > 0) built[move.to].stage.unfold(r)
            if (r > 0.12 && !move.shown) {
                move.shown = true
                rig.setView(viewFor(move.to, move.focus), { rate: 1.9 })
            }
        }
        applyWeather(smooth(move.end * 0.15, move.end * 0.8, t))
        if (t >= move.end) finish(move)
    }

    const go = (place, focus = null) => {
        if (place === state.place) {
            const changed = focus !== state.focus
            state.focus = focus
            if (state.move) {
                state.move.focus = focus
                state.queued = null
                if (state.move.shown) rig.setView(viewFor(place, focus))
            } else if (changed) {
                rig.setView(viewFor(place, focus), { rate: calm ? 9 : 2.1, cut: calm })
                if (focus) built[place]?.greet?.(focus)
            }
            return
        }
        if (state.move) {
            state.queued = [place, focus]
            return
        }
        begin(place, focus)
        if (calm) {
            finish(state.move)
            rig.setView({ ...viewFor(place, focus) }, { cut: true })
        }
    }

    // ---- pointing at things -----------------------------------------------------------
    const ray = new Raycaster()
    const at = new Vector2()
    const hover = { id: null, listed: null, dirty: false, inside: false }
    const pick = () => {
        if (state.move || !hover.inside) return null
        ray.setFromCamera(at, rig.camera)
        // the bell stands beside the book, whichever page is open
        const hot = built[state.place]?.stage.hot || []
        const hit = ray.intersectObjects([...hot, ...around.bell.hot], false)[0]
        return hit ? hit.object.userData.id : null
    }
    const ring = () => {
        around.bell.ring()
        chime.ring(STRIKES)
    }

    // ---- HTML markers pinned to places in the scene --------------------------------------
    const markers = new Map()
    const free = { x: 0, y: 0, w: 1, h: 1 }
    const size = { w: 1, h: 1 }
    const v = new Vector3()
    const placeMarkers = () => {
        const spread = built[state.place]
        for (const [key, el] of markers) {
            let point = null
            if (!state.move) point = key === BELL ? around.bell.where(v) : spread?.stage.where(key, v)
            let ok = false
            if (point) {
                v.project(rig.camera)
                const x = (v.x * 0.5 + 0.5) * size.w
                const y = (-v.y * 0.5 + 0.5) * size.h
                ok = v.z < 1 && x > free.x + 8 && x < free.x + free.w - 8 && y > free.y + 24 && y < free.y + free.h - 4
                if (ok) {
                    // the label keeps inside the clearing, its stem stays on the building
                    const half = (el.firstElementChild?.offsetWidth || 0) / 2 + 6
                    const slide = half * 2 > free.w ? 0 : Math.max(free.x + half - x, 0) - Math.max(x + half - free.x - free.w, 0)
                    el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
                    el.style.setProperty("--slide", `${slide.toFixed(0)}px`)
                }
            }
            if (el.dataset.on !== String(ok)) el.dataset.on = ok
        }
    }

    // ---- the loop ----------------------------------------------------------------------
    let frame = 0
    let last = 0
    let running = true
    let slow = 0
    let watched = 0
    const tick = (stamp) => {
        frame = requestAnimationFrame(tick)
        const raw = (stamp - last) / 1000
        last = stamp
        const dt = Math.min(0.05, Math.max(0.001, raw))
        state.time += dt * (calm ? 0.25 : 1)
        air.uTime.value = state.time
        advance(dt)
        rig.update(dt, calm)
        around.bell.update(dt, calm)
        air.uFogStart.value = rig.distance() - 4.5
        for (const [name, spread] of Object.entries(built)) {
            if (!spread.stage.root.visible) continue
            spread.stage.update(state.time, calm ? dt * 0.25 : dt)
            spread.tide?.(dt)
            for (const mesh of spread.stage.hot) {
                const id = mesh.userData.id
                const want = name === state.place && (id === hover.id || id === hover.listed) ? 1 : 0
                const u = mesh.material.uniforms.uHover
                u.value += (want - u.value) * Math.min(1, dt * 9)
            }
        }
        if (hover.dirty) {
            hover.dirty = false
            hover.id = pick()
            canvas.style.cursor = hover.id ? "pointer" : ""
        }
        renderer.render(scene, rig.camera)
        placeMarkers()

        // step the resolution down if this machine cannot keep up
        if (!state.move && raw < 0.25) {
            watched += 1
            slow += raw
            if (watched >= 90) {
                if (slow / watched > 0.027 && ratio > 0.8) {
                    ratio = Math.max(0.8, ratio * 0.8)
                    renderer.setPixelRatio(ratio)
                }
                watched = slow = 0
            }
        }
    }

    const play = () => {
        if (!running || document.hidden || frame) return
        last = performance.now()
        frame = requestAnimationFrame(tick)
    }
    const pause = () => {
        cancelAnimationFrame(frame)
        frame = 0
    }
    const onVisibility = () => (document.hidden ? pause() : play())
    const onContextLost = (event) => {
        event.preventDefault()
        pause()
        onLost()
    }
    document.addEventListener("visibilitychange", onVisibility)
    canvas.addEventListener("webglcontextlost", onContextLost)

    book.open(0)
    onProgress(0.7)
    await breath()
    ensure(order[0])
    onProgress(0.9)
    await breath()

    // cut the remaining spreads while the reader looks at the cover
    let idle = 0
    const later = () => {
        const next = order.find((name) => !built[name])
        if (!running || !next) return
        if (!state.move) ensure(next)
        idle = setTimeout(later, 350)
    }
    idle = setTimeout(later, 900)

    return {
        start(place, focus, { cut = calm } = {}) {
            rig.setView(COVER, { cut: true })
            if (place !== "cover") {
                go(place, focus)
                if (!cut) {
                    // arriving by a direct link: the book already lies open
                    state.move.t = state.move.rise[0]
                    rig.setView({ ...READING }, { cut: true })
                } else if (state.move) {
                    finish(state.move)
                    rig.setView({ ...viewFor(place, focus) }, { cut: true })
                }
            }
            play()
            onProgress(1)
        },
        go,
        resize(w, h) {
            size.w = w
            size.h = h
            renderer.setSize(w, h, false)
            rig.resize(w, h)
        },
        setFree(rect) {
            Object.assign(free, rect)
            rig.setFree(rect)
        },
        turn: rig.turn,
        zoom: rig.zoom,
        pointer(x, y, inside) {
            hover.inside = inside
            hover.dirty = true
            at.set(x * 2 - 1, 1 - y * 2)
            rig.lean(inside ? x * 2 - 1 : 0, inside ? y * 2 - 1 : 0)
        },
        press() {
            const id = pick()
            if (id === BELL) ring()
            else if (id) onPick(id)
            return id
        },
        ring,
        point(id) {
            hover.listed = id
        },
        mark(id, el) {
            if (el) markers.set(id, el)
            else markers.delete(id)
        },
        setLedger(weeks) {
            ledger = weeks
            built.harbour?.setLedger(weeks)
        },
        act(id) {
            built[state.place]?.actions?.[id]?.()
        },
        dispose() {
            running = false
            pause()
            clearTimeout(idle)
            document.removeEventListener("visibilitychange", onVisibility)
            canvas.removeEventListener("webglcontextlost", onContextLost)
            for (const spread of Object.values(built)) {
                spread.stage.dispose()
                spread.map.dispose()
            }
            scene.traverse((o) => {
                o.geometry?.dispose()
                o.material?.dispose?.()
            })
            book.dispose()
            chime.dispose()
            renderer.dispose()
        },
    }
}
