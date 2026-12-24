import { Group } from "three"
import { KIND, Paper, ridge, shadeOf } from "../kit"
import { PIGMENT } from "../palette"
import { Stage } from "../stage"
import { beam, birds, glows, leaves, mist, smoke } from "../effects"
import { field, lane, wash } from "../textures"
import { flag, lampPost, person, pond, TRIM } from "./common"

const QUAY = 0.42
const COLS = [6, 5, 7, 6, 5, 7, 6, 5, 6] // nine houses, fifty-three weeks
const STEP = 0.298
const ROW = 0.4

export const ground = {
    title: "The Harbour of Open Things",
    motto: "a window for every day of the year",
    folio: 4,
    paint(ctx) {
        field(ctx, "#8d8a72", 0.7, 0.3, 17)
        wash(ctx, [[-9.6, -1.4], [9.6, -1.4], [9.6, 4.9], [-9.6, 4.9]], "#4d6878", 0.95)
        lane(ctx, [[-9.3, -2.2], [9.3, -2.2]], 0.8, "#c3ad82")
    },
}

const sail = (p, x, y, w, h, belly, color) => {
    // a square sail filled with wind, in vertical strips
    const n = 7
    for (let i = 0; i < n; i++) {
        const a = i / n
        const b = (i + 1) / n
        const bulge = (t) => Math.sin(t * Math.PI) * belly
        const xa = (a - 0.5) * w
        const xb = (b - 0.5) * w
        const d = Math.hypot(xb - xa, bulge(b) - bulge(a))
        p.at(x + bulge((a + b) / 2), y, -(xa + xb) / 2, Math.PI / 2 + Math.atan2(bulge(b) - bulge(a), xb - xa), () => p.cut([[-d / 2 - 0.005, 0], [d / 2 + 0.005, 0], [d / 2, h], [-d / 2, h]], 0.014, i % 2 ? shadeOf(color, 0.93) : color, KIND.metal, null))
    }
}

const hull = (p, l, h, w, color, band) => {
    const side = [[-l / 2, h * 1.15], [-l * 0.46, h * 0.1], [-l * 0.38, 0], [l * 0.36, 0], [l * 0.45, h * 0.35], [l * 0.56, h * 1.3], [l * 0.3, h], [-l * 0.3, h]]
    for (const s of [-1, 1]) {
        p.at(0, 0, s * w * 0.5, [s * -0.12, 0, 0], () => {
            p.cut(side, 0.03, color, KIND.plank, PIGMENT.cream, 0, 0, -0.015)
            p.cut([[-l * 0.485, h * 0.78], [l * 0.5, h * 0.78], [l * 0.53, h * 0.95], [-l * 0.49, h * 0.95]], 0.012, band, 0, null, 0, 0, s > 0 ? 0.012 : -0.03)
        })
    }
    p.box(0, h * 0.72, 0, l * 0.86, 0.03, w * 1.02, PIGMENT.timberPale, KIND.plank)
    p.box(-l * 0.47, h * 0.1, 0, 0.04, h, w * 0.92, color, KIND.plank)
}

export const createHarbour = (air, small, ids) => {
    const stage = new Stage(air)

    const hill = new Paper(140)
    ridge(hill, 0, 18.6, 5.4, "#5f6a62", { trees: 24, seed: 31, pines: true })
    stage.stand(hill, { z: -5.85, delay: 0 })

    // --- the terrace: every window is one day, lit by what was made on it -----------------
    const town = new Paper(141)
    const colors = ["#c9a878", "#a7654a", "#d9c79c", "#7f8d8c", "#c58b4a", "#b7b093", "#8f5a48", "#cdb27c", "#8a937d"]
    const spans = []
    const total = COLS.reduce((s, c) => s + c * STEP + 0.1, -0.1)
    let x0 = -total / 2
    let week = 0
    COLS.forEach((cols, i) => {
        const w = cols * STEP
        const cx = x0 + w / 2
        const h = 0.62 + 7 * ROW + 0.12
        const d = 1.0 + (i % 3) * 0.12
        town.box(cx, 0, -d / 2, w + 0.02, h, d, colors[i], KIND.stone)
        town.box(cx, h, -d / 2 + 0.03, w + 0.12, 0.07, d + 0.1, TRIM)
        if (i % 2) {
            // stepped gable, as the merchants liked them
            const g = []
            const steps = 4
            for (let s = 0; s < steps; s++) g.push([-w / 2 + (s * w) / 2 / steps, s * 0.3], [-w / 2 + (s * w) / 2 / steps, (s + 1) * 0.3])
            const right = g.map(([px, py]) => [-px, py]).reverse()
            town.cut([...g, ...right], 0.1, colors[i], KIND.stone, PIGMENT.cream, cx, h + 0.07, -0.1)
            town.window(cx, h + 0.32, 0.005, 0.2, 0.36, { frame: TRIM })
            town.at(cx, h, -d / 2 - 0.1, Math.PI / 2, () => town.roof(0, 0, 0, d - 0.1, 1.0, w, "#7a4a38"))
        } else {
            town.roof(cx, h, -d / 2, w + 0.1, 1.05, d + 0.16, i % 4 ? "#6b5a52" : "#7a4a38")
            town.box(cx, h + 0.1, -0.2, 0.42, 0.46, 0.36, colors[i], KIND.stone)
            town.gable(cx, h + 0.56, -0.02, 0.5, 0.34, 0.05, colors[i])
            town.window(cx, h + 0.2, -0.015, 0.2, 0.28, { arch: 0, frame: TRIM })
        }
        town.chimney(cx + w * 0.3, h + 0.5, -d / 2, 0.8)
        // ground floor: a door, an awning, a lit shop
        town.box(cx - w * 0.28, 0, 0.02, 0.24, 0.46, 0.04, [PIGMENT.oxblood, PIGMENT.blueDark, PIGMENT.mossDark][i % 3], KIND.plank)
        town.window(cx + w * 0.14, 0.12, 0.005, w * 0.36, 0.32, { arch: 0, frame: PIGMENT.timber })
        if (i % 2 === 0) town.at(cx + w * 0.14, 0.48, 0.12, [0.5, 0, 0], () => { for (let s = 0; s < 6; s++) town.box(-w * 0.2 + s * w * 0.08, 0, 0, w * 0.08, 0.02, 0.3, s % 2 ? PIGMENT.cream : [PIGMENT.oxblood, PIGMENT.ochre][(i / 2) % 2]) })
        for (let c = 0; c < cols; c++, week++) {
            const wx = x0 + (c + 0.5) * STEP
            for (let day = 0; day < 7; day++) {
                // Sunday at the top, as on the calendar
                const y = 0.62 + (6 - day) * ROW
                town.sheet([[-0.092, -0.012], [0.092, -0.012], [0.092, 0.262], [-0.092, 0.262]].map(([a, b]) => [wx + a, y + b]), 0.008, TRIM, KIND.metal)
                const from = town.kinds.length
                town.at(wx, y, 0, 0, () => town.sheet([[-0.072, 0], [0.072, 0], [0.072, 0.245], [-0.072, 0.245]], 0.02, "#ffffff", KIND.day, 0.144, 0.245))
                spans.push([week, day, from, town.kinds.length])
            }
        }
        x0 += w + 0.1
    })
    const townPiece = stage.stand(town, { y: QUAY, z: -2.75, delay: 0.3, id: "ledger" })
    const setLedger = (weeks) => {
        const kind = townPiece.mesh.geometry.attributes.kind
        for (const [w, d, from, to] of spans) {
            const level = weeks[weeks.length - 53 + w]?.[d]?.level ?? 0
            for (let i = from; i < to; i++) kind.setX(i, KIND.day + [0.01, 0.3, 0.5, 0.7, 0.9][level])
        }
        kind.needsUpdate = true
    }

    // --- quay ---------------------------------------------------------------------------
    const quay = new Paper(142)
    quay.box(0, 0, 0, 18.4, QUAY, 1.7, "#a39a80", KIND.stone)
    quay.box(0, QUAY - 0.04, 0.84, 18.4, 0.08, 0.12, TRIM)
    for (let i = 0; i < 15; i++) quay.tube(-8.4 + i * 1.2, QUAY, 0.72, 0.055, 0.07, 0.17, PIGMENT.iron, KIND.metal, 7)
    const lamps = []
    for (const x of [-7.2, -3.6, -0.9, 2.6, 6.1]) lamps.push([x, lampPost(quay, x, QUAY, 0.45, 0.82), -1.55, 1.3, "#ffbd63", 0.75])
    for (const [x, z, n] of [[-6.2, 0.35, 4], [1.2, 0.4, 5], [4.4, 0.3, 3]]) for (let i = 0; i < n; i++) quay.tube(x + (i % 3) * 0.26, QUAY + (i > 2 ? 0.28 : 0), z + (i % 2) * 0.1, 0.11, 0.1, 0.28, i % 2 ? PIGMENT.timberPale : PIGMENT.timber, KIND.plank, 9)
    for (const [x, z] of [[-1.9, 0.35], [3.7, 0.3], [7.0, 0.4]]) { quay.box(x, QUAY, z, 0.34, 0.26, 0.3, PIGMENT.timberPale, KIND.plank); quay.box(x + 0.1, QUAY + 0.26, z, 0.24, 0.2, 0.22, "#8d6b45", KIND.plank) }
    for (const [x, c] of [[-4.6, "#4a5a62"], [-4.3, "#7c3a2a"], [0.4, "#8a6a34"], [5.2, "#5a6b58"], [2.1, "#3f4a52"]]) person(quay, x, QUAY, 0.3, 0.46, c, { ry: x * 2 })
    stage.stand(quay, { z: -2.0, delay: 0.15 })

    // --- three ships, three repositories ----------------------------------------------------
    const cutter = new Paper(150)
    hull(cutter, 1.9, 0.42, 0.55, "#5d6f5a", PIGMENT.cream)
    cutter.tube(0.12, 0.3, 0, 0.035, 0.02, 2.6, PIGMENT.timber, 0, 6)
    cutter.at(0.1, 0.62, 0, [0, 0, Math.PI / 2 - 0.05], () => cutter.tube(0, 0, 0, 0.02, 0.015, 1.05, PIGMENT.timber, 0, 5))
    cutter.cut([[0.08, 0.7], [-0.92, 0.66], [-0.66, 2.1], [0.08, 2.4]], 0.014, "#c9803a", KIND.metal, PIGMENT.cream)
    cutter.cut([[0.2, 0.62], [1.02, 0.56], [0.2, 2.55]], 0.014, "#e2c38e", KIND.metal, PIGMENT.cream)
    // twelve moons sewn on the mainsail
    for (let i = 0; i < 12; i++) cutter.at(-0.66 + (i % 4) * 0.19, 1.0 + Math.floor(i / 4) * 0.3, 0.018, 0, () => cutter.sheet(Array.from({ length: 10 }, (_, k) => [Math.cos((k / 10) * 6.283) * 0.055, Math.sin((k / 10) * 6.283) * 0.055]), 0, "#f3e6c4", KIND.metal))
    person(cutter, -0.55, 0.32, 0, 0.42, "#3f4a52")

    const ferry = new Paper(151)
    hull(ferry, 2.5, 0.42, 0.72, "#8c3227", PIGMENT.cream)
    ferry.box(-0.1, 0.32, 0, 1.75, 0.38, 0.56, PIGMENT.white, KIND.plank)
    for (let i = 0; i < 7; i++) ferry.window(-0.82 + i * 0.24, 0.4, 0.284, 0.14, 0.2, { arch: 0, frame: PIGMENT.brass })
    ferry.box(-0.1, 0.7, 0, 1.95, 0.05, 0.74, "#5d6a70")
    for (let i = 0; i < 6; i++) person(ferry, -0.8 + i * 0.25, 0.75, (i % 2) * 0.16 - 0.08, 0.32, ["#4a5a62", "#7c3a2a", "#5a6b58", "#8a6a34"][i % 4])
    for (const s of [-1, 1]) for (const x of [-0.95, 0.75]) ferry.tube(x, 0.75, s * 0.3, 0.012, 0.012, 0.5, PIGMENT.iron, 0, 4)
    for (let i = 0; i < 9; i++) ferry.box(-0.94 + i * 0.21, 1.25, 0, 0.21, 0.025, 0.72, i % 2 ? PIGMENT.cream : PIGMENT.ochre)
    ferry.tube(0.95, 0.32, 0, 0.1, 0.1, 1.05, PIGMENT.iron, KIND.metal, 9)
    ferry.tube(0.95, 1.1, 0, 0.104, 0.104, 0.13, PIGMENT.ochre, KIND.metal, 9)

    const barque = new Paper(152)
    hull(barque, 3.1, 0.58, 0.78, "#3c5261", PIGMENT.brass)
    barque.box(-1.05, 0.44, 0, 0.85, 0.42, 0.7, "#4b3b2b", KIND.plank)
    for (let i = 0; i < 3; i++) barque.window(-1.32 + i * 0.26, 0.52, 0.355, 0.15, 0.2, { arch: 0, frame: PIGMENT.brass })
    for (const [mx, mh] of [[-0.85, 2.7], [0.1, 3.4], [0.95, 2.9]]) {
        barque.tube(mx, 0.4, 0, 0.045, 0.02, mh, PIGMENT.timber, 0, 6)
        for (const [k, sw, sh] of [[0.24, 1.25, 0.72], [0.52, 1.0, 0.6], [0.76, 0.7, 0.42]]) {
            // yards braced hard round, so the sails show their faces
            barque.at(mx, 0.4 + mh * k, 0, -0.95, () => {
                sail(barque, 0.05, 0, sw, sh, 0.2, "#e8dcbd")
                barque.at(0.02, sh, 0, [Math.PI / 2, 0, 0], () => barque.tube(0, -sw * 0.55, 0, 0.018, 0.018, sw * 1.1, PIGMENT.timber, 0, 4))
            })
        }
    }
    barque.at(1.5, 0.75, 0, [0, 0, -1.15], () => barque.tube(0, 0, 0, 0.03, 0.015, 0.95, PIGMENT.timber, 0, 5))
    person(barque, 0.5, 0.42, 0.1, 0.44, "#7c3a2a")

    const berths = [[-5.5, 0.72, 0.1], [-0.2, 0.55, 0], [4.35, 0.85, -0.06]]
    const ships = [cutter, ferry, barque].map((p, i) => {
        const float = new Group()
        float.position.set(berths[i][0], 0.03, berths[i][1])
        float.rotation.y = berths[i][2]
        stage.add(float)
        const piece = stage.stand(p, { parent: float, delay: 0.5 + i * 0.15, id: ids[i] })
        return { float, piece }
    })
    flag(stage, ships[2].piece, 0.1, 3.78, 0, PIGMENT.oxblood, 0.5, 0.2)
    flag(stage, ships[0].piece, 0.12, 2.85, 0, PIGMENT.ochre, 0.36, 0.16)

    // --- lighthouse on its rock ----------------------------------------------------------------
    const light = new Paper(160)
    light.tube(0, 0, 0, 0.98, 0.7, 0.42, "#6b675c", KIND.stone, 8)
    light.tube(0.25, 0, 0.35, 0.8, 0.5, 0.26, "#5f5b52", KIND.stone, 7)
    for (let i = 0; i < 5; i++) {
        const r0 = 0.5 - i * 0.045
        light.tube(0, 0.42 + i * 0.52, 0, r0, r0 - 0.045, 0.52, i % 2 ? "#a4432f" : PIGMENT.white, KIND.stone, 14)
    }
    for (let i = 0; i < 3; i++) light.window(0, 0.8 + i * 0.75, 0.46 - i * 0.075, 0.12, 0.24, { frame: TRIM })
    light.box(0, 0.42, 0.47, 0.22, 0.42, 0.06, PIGMENT.blueDark, KIND.plank)
    light.tube(0, 3.02, 0, 0.42, 0.42, 0.06, PIGMENT.iron, KIND.metal, 14)
    light.tube(0, 3.08, 0, 0.21, 0.21, 0.42, "#ffe3a3", KIND.metal, 10)
    for (let i = 0; i < 8; i++) light.box(Math.cos((i / 8) * 6.283) * 0.23, 3.08, Math.sin((i / 8) * 6.283) * 0.23, 0.025, 0.42, 0.025, PIGMENT.iron, KIND.metal)
    light.ring(0, 3.25, 0, 0.41, 0.012, PIGMENT.iron, KIND.metal, [Math.PI / 2, 0, 0])
    light.cone(0, 3.5, 0, 0.32, 0.36, "#a4432f", KIND.slate, 12)
    light.ball(0, 3.9, 0, 0.04, PIGMENT.brass, KIND.metal)
    const lightPiece = stage.stand(light, { x: 8.05, z: 2.1, delay: 0.7 })
    const lamp = new Group()
    lamp.position.set(8.05, 3.28, 2.1)
    lamp.add(beam(stage.air, 12, 1.15))
    const other = beam(stage.air, 12, 1.15)
    other.rotation.y = Math.PI
    lamp.add(other)
    stage.add(lamp)
    stage.anchor("lighthouse", 8.05, 3.3, 2.2)

    // crane, buoy, small boats
    const crane = new Paper(161)
    crane.box(0, 0, 0, 0.5, 0.5, 0.5, PIGMENT.timber, KIND.plank)
    crane.box(0, 0.5, 0, 0.12, 1.5, 0.12, PIGMENT.timber, KIND.plank)
    const cranePiece = stage.stand(crane, { x: -8.3, y: QUAY, z: -1.75, delay: 0.45 })
    const jib = new Paper(162)
    jib.at(0, 0, 0, [0, 0, -1.02], () => jib.box(0, 0, 0, 0.09, 1.9, 0.09, PIGMENT.timberPale, KIND.plank))
    jib.tube(1.6, -0.1, 0, 0.008, 0.008, 1.05, PIGMENT.iron, 0, 3)
    jib.box(1.6, -0.42, 0, 0.36, 0.32, 0.36, PIGMENT.timberPale, KIND.plank)
    const arm = stage.attach(cranePiece, jib, 0, 1.75, 0)
    const buoy = new Group()
    const buoyPaper = new Paper(163)
    buoyPaper.tube(0, -0.05, 0, 0.2, 0.15, 0.2, "#a4432f", KIND.metal, 9)
    for (let i = 0; i < 3; i++) buoyPaper.at(Math.cos(i * 2.09) * 0.11, 0.15, Math.sin(i * 2.09) * 0.11, [Math.sin(i * 2.09) * -0.2, 0, Math.cos(i * 2.09) * 0.2], () => buoyPaper.tube(0, 0, 0, 0.012, 0.012, 0.4, PIGMENT.iron, KIND.metal, 4))
    buoyPaper.ball(0, 0.58, 0, 0.05, "#ffd68c", KIND.metal)
    buoy.add(stage.mesh(buoyPaper))
    stage.add(buoy)

    pond(stage, -9.35, 9.35, -1.2, 4.9)
    stage.reflect([townPiece, lightPiece, ...ships.map((s) => s.piece)])
    const funnel = smoke(stage.air, [[0.75, 1.5, 0.55, 0.9]], 10)
    stage.add(funnel)
    stage.add(smoke(stage.air, [[-6.8, 5.1, -3.3, 0.8], [-1.1, 5.1, -3.3, 0.8], [4.4, 5.1, -3.3, 0.8]], 8, "#b9b6b0"))
    stage.add(glows(stage.air, [
        ...lamps, [8.05, 3.28, 2.1, 2.6, "#ffe0a0", 0.75], [8.05, 3.28, 2.1, 0.9, "#fff4d0", 0.7],
        [-5, 2, -2.4, 6, "#ff9d48", 0.12], [0, 2, -2.4, 6, "#ff9d48", 0.12], [5, 2, -2.4, 6, "#ff9d48", 0.12],
    ]))
    stage.add(mist(stage.air, [
        [-6, 0.1, -1.0, 12, 1.3, 0.55], [5, 0.1, -0.9, 13, 1.1, 0.5], [0, 3.6, -3.6, 16, 2.6, 0.55], [8, 3.8, -4.6, 14, 3.4, 0.7],
        [-3, 0.06, 1.9, 11, 0.8, 0.5], [6, 0.06, 3.1, 12, 0.7, 0.45], [-7, 0.06, 4.1, 11, 0.6, 0.45],
    ], 12))
    stage.add(birds(stage.air, [[3.8, 4.3, 0.4, 1.7, 7, 0.55], [-4.6, 3.6, 0.6, 1.5, 6, -0.6]], { color: "#f1ebdd", size: 0.17 }))
    stage.add(leaves(stage.air, small ? 14 : 34, { box: [9.6, 5, 5], centre: [0, 0.05, 0], size: 0.08, seed: 19 }))

    const shine = { t: 0 }
    stage.tick((t, dt) => {
        ships.forEach(({ float }, i) => {
            float.position.y = 0.03 + Math.sin(t * 0.9 + i * 2) * 0.03
            float.rotation.z = Math.sin(t * 0.7 + i * 1.7) * 0.025
            float.rotation.x = Math.sin(t * 0.55 + i) * 0.02
        })
        lamp.rotation.y = -t * 0.4
        lamp.visible = stage.amount > 0.9
        arm.rotation.y = Math.sin(t * 0.2) * 0.7
        const k = Math.max(0.001, stage.air.uOpen.value)
        buoy.scale.setScalar(k)
        buoy.position.set(1.9, 0.06 + Math.sin(t * 1.3) * 0.03, 3.2)
        buoy.rotation.set(Math.sin(t * 1.1) * 0.15, 0, Math.cos(t * 0.9) * 0.15)
        shine.t = Math.max(0, shine.t - dt * 0.16)
        stage.air.uBlaze.value = Math.min(1, shine.t * 1.6)
    })

    ids.forEach((id, i) => stage.anchor(id, berths[i][0] + [0, -0.1, 0.1][i], [3.1, 1.7, 4.2][i], berths[i][1]))
    stage.anchor("ledger", 0, 4.75, -2.6)
    const views = {
        main: { target: [0.3, 2.45, -0.9], azimuth: -0.12, tilt: 0.15, w: 19.6, h: 9, wPhone: 9 },
        ledger: { target: [0, 2.35, -2.6], azimuth: 0, tilt: 0.05, w: 17.4, h: 6.2, wPhone: 9 },
    }
    ids.forEach((id, i) => { views[id] = { target: [berths[i][0], [1.4, 0.9, 1.9][i], berths[i][1]], azimuth: [0.24, 0.1, -0.24][i], tilt: 0.11, w: [4.2, 4.4, 5.6][i], h: [3.6, 3.0, 5][i], wPhone: [3.6, 3.8, 4.8][i] } })

    return { stage, views, setLedger, actions: { lighthouse: () => { shine.t = 1 } } }
}
