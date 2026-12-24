import { Group, Path, Shape } from "three"
import { autumn, bush, KIND, Paper, pine, poplar, ridge, tree } from "../kit"
import { PIGMENT } from "../palette"
import { Stage } from "../stage"
import { birds, glows, leaves, mist, smoke } from "../effects"
import { fallen, field, lane, tufts, wash } from "../textures"
import { flag, lampPost, person, river, TRIM, WALL, wheelOf } from "./common"

const RIVER = [[-10, 4.0, 0.72], [-8.4, 2.75, 0.72], [-6.2, 2.35, 0.7], [-3.2, 2.8, 0.7], [0.8, 3.7, 0.72], [5, 3.75, 0.74], [10, 3.1, 0.8]]
const BAYS = [-4.7, 0, 4.7]
const FLOOR = 0.3
const W = 4.35
const H = 2.75

export const ground = {
    title: "The Guildhall of Three Trades",
    motto: "whose wheels are turned by the same river",
    folio: 3,
    paint(ctx) {
        field(ctx, "#b39a55", 0.75, 0.3, 12)
        wash(ctx, [[-8.6, -4], [8.6, -4], [8.8, 1.3], [-8.4, 1.3]], "#c9b283", 0.7)
        ctx.save()
        ctx.strokeStyle = "rgba(74,50,22,0.3)"
        ctx.lineWidth = 0.018
        for (let z = -0.8; z < 1.3; z += 0.16) for (let x = -8 + ((z * 100) % 3) * 0.05; x < 8.2; x += 0.3) ctx.strokeRect(x, z, 0.27, 0.13)
        ctx.restore()
        lane(ctx, [[-9.4, 1.5], [-5, 1.35], [0, 1.6], [4, 1.8], [9.4, 1.2]], 0.42)
        lane(ctx, [[1.4, 1.7], [1.9, 2.8], [2.1, 4.9]], 0.36)
        tufts(ctx, 260, 15, [-9, 9, 1.8, 4.8])
        fallen(ctx, 340, 16, [-9, 9, -0.6, 4.8])
    },
}

const gear = (r, teeth, color, thick = 0.1) => {
    const p = new Paper(teeth)
    const shape = new Shape()
    for (let i = 0; i < teeth; i++) {
        const step = (Math.PI * 2) / teeth
        const a = i * step
        for (const [f, k] of [[0, 0.9], [0.18, 1.06], [0.45, 1.06], [0.62, 0.9]]) {
            const x = Math.cos(a + f * step) * r * k
            const y = Math.sin(a + f * step) * r * k
            if (i === 0 && f === 0) shape.moveTo(x, y)
            else shape.lineTo(x, y)
        }
    }
    shape.closePath()
    const spokes = 5
    for (let i = 0; i < spokes; i++) {
        const hole = new Path()
        const a0 = (i / spokes) * Math.PI * 2 + 0.16
        const a1 = ((i + 1) / spokes) * Math.PI * 2 - 0.16
        hole.absarc(0, 0, r * 0.7, a0, a1, false)
        hole.absarc(0, 0, r * 0.3, a1 - 0.12, a0 + 0.12, true)
        hole.closePath()
        shape.holes.push(hole)
    }
    p.cut(shape, thick, color, KIND.plain, PIGMENT.brassDark, 0, 0, -thick / 2)
    p.at(0, 0, -thick, [Math.PI / 2, 0, 0], () => p.tube(0, 0, 0, r * 0.13, r * 0.13, thick * 2, PIGMENT.iron, KIND.metal, 10))
    return p
}

export const createGuildhall = (air, small, ids) => {
    const stage = new Stage(air)

    const hill = new Paper(80)
    ridge(hill, 0, 18.5, 2.9, "#a08a4e", { trees: 40, seed: 23 })
    stage.stand(hill, { z: -5.8, delay: 0 })

    // --- the hall: a doll's house with its front wall left off ----------------------
    const rooms = BAYS.map((x, i) => {
        const p = new Paper(81 + i)
        const back = ["#c98f5a", "#8c9a8a", "#7f8fa0"][i]
        p.box(0, -FLOOR, 0, W + 0.35, FLOOR, 2.5, PIGMENT.limestoneDark, KIND.stone)
        p.box(0, 0, -1.15, W, H + 0.1, 0.1, back, KIND.metal)
        // wainscot and rail
        p.box(0, 0, -1.08, W, 0.8, 0.05, PIGMENT.timberPale, KIND.plank)
        p.box(0, 0.8, -1.06, W, 0.05, 0.09, PIGMENT.timber)
        p.box(0, -0.0, 0, W, 0.03, 2.3, "#b98f5c", KIND.plank)
        for (const s of [-1, 1]) p.box(s * (W / 2), 0, 0, 0.12, H, 2.4, WALL, KIND.stone)
        for (let b = 0; b < 4; b++) p.box(0, H - 0.08, -0.95 + b * 0.62, W, 0.12, 0.09, PIGMENT.timber, KIND.plank)
        p.box(0, H, 0, W + 0.1, 0.07, 2.4, PIGMENT.timber, KIND.plank)
        // front: one sheet, gabled, with a wide pointed opening
        const front = new Shape()
        front.moveTo(-W / 2 - 0.16, 0)
        front.lineTo(W / 2 + 0.16, 0)
        front.lineTo(W / 2 + 0.16, H + 0.1)
        front.lineTo(0, H + 2.25)
        front.lineTo(-W / 2 - 0.16, H + 0.1)
        front.closePath()
        const arch = new Path()
        arch.moveTo(-W / 2 + 0.2, 0.02)
        arch.lineTo(-W / 2 + 0.2, 1.55)
        arch.quadraticCurveTo(-W / 2 + 0.35, 2.35, 0, 2.78)
        arch.quadraticCurveTo(W / 2 - 0.35, 2.35, W / 2 - 0.2, 1.55)
        arch.lineTo(W / 2 - 0.2, 0.02)
        arch.closePath()
        front.holes.push(arch)
        p.cut(front, 0.1, WALL, KIND.stone, PIGMENT.cream, 0, 0, 1.16)
        p.at(0, H + 0.05, 0.05, Math.PI / 2, () => p.roof(0, 0, 0, 2.6, 2.2, W + 0.6, ["#9b6a48", "#7f7567", "#6f7780"][i], KIND.slate, 0.09))
        for (const w of [-0.55, 0, 0.55]) p.window(w, 3.28, 1.265, 0.32, w ? 0.62 : 0.88, { frame: TRIM })
        p.ring(0, 4.42, 1.27, 0.17, 0.03, TRIM, 0)
        for (const s of [-1, 1]) p.pinnacle(s * (W / 2 + 0.1), H + 0.1, 1.2, 0.17, 0.95, TRIM)
        p.pinnacle(0, H + 2.05, 1.2, 0.14, 0.8, TRIM)
        // steps
        p.box(0, -FLOOR, 1.4, 1.7, FLOOR * 0.66, 0.34, TRIM, KIND.stone)
        p.box(0, -FLOOR, 1.66, 2.0, FLOOR * 0.33, 0.3, TRIM, KIND.stone)
        return p
    })

    // I. Front-End Craft: a press, and six sheets hung to dry
    const craft = rooms[0]
    for (const s of [-1, 1]) craft.box(-0.45 + s * 0.42, 0, -0.35, 0.14, 1.75, 0.16, PIGMENT.timber, KIND.plank)
    craft.box(-0.45, 1.62, -0.35, 1.12, 0.2, 0.22, PIGMENT.timber, KIND.plank)
    craft.box(-0.45, 0.5, -0.2, 0.74, 0.09, 1.15, PIGMENT.timberPale, KIND.plank)
    for (const s of [-1, 1]) craft.box(-0.45 + s * 0.3, 0, 0.25, 0.07, 0.5, 0.07, PIGMENT.timber)
    craft.box(-0.45, 0.59, 0.12, 0.52, 0.015, 0.4, PIGMENT.cream)
    craft.box(1.35, 0, -0.55, 0.95, 0.72, 0.5, PIGMENT.timberPale, KIND.plank)
    for (let i = 0; i < 6; i++) craft.tube(1.0 + i * 0.14, 0.72, -0.5 + (i % 2) * 0.14, 0.05, 0.06, 0.13 + (i % 3) * 0.04, ["#a2472f", "#cf8f33", "#4f7480", "#6f7f48", "#7c4a5c", "#2a221a"][i], KIND.metal, 7)
    person(craft, -1.2, 0.03, 0.1, 0.92, "#5a6b58", { hat: PIGMENT.ochre, ry: 1 })
    person(craft, 1.35, 0.03, 0.15, 0.88, "#7c3a2a", { hat: PIGMENT.iron, ry: 3.4 })
    for (const x of [-1.6, 1.6]) craft.window(x * 0.92, 1.05, -1.09, 0.42, 0.95, { frame: PIGMENT.timber })

    // II. Lead & Manage: one round table, six chairs, everybody at it
    const lead = rooms[1]
    lead.tube(0, 0, 0, 0.12, 0.2, 0.55, PIGMENT.timber, KIND.plank, 8)
    lead.tube(0, 0.55, 0, 0.92, 0.92, 0.07, PIGMENT.timberPale, KIND.metal, 20)
    for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2 + 0.5
        person(lead, Math.sin(t) * 1.2, 0.03, Math.cos(t) * 0.82, 0.86, ["#4a5a62", "#7c3a2a", "#5a6b58", "#8a6a34", "#5b4a66", "#3f4a52"][i], { hat: [PIGMENT.iron, PIGMENT.ochre, PIGMENT.oxblood][i % 3], ry: t + Math.PI })
        lead.box(Math.sin(t) * 0.6, 0.62, Math.cos(t) * 0.42, 0.22, 0.012, 0.16, PIGMENT.cream)
    }
    lead.cut([[-0.75, 0], [0.75, 0], [0.75, 0.95], [-0.75, 0.95]], 0.03, "#e6d3a4", 0, PIGMENT.brass, 0, 1.2, -1.09)
    lead.cut([[-0.55, 0.15], [-0.2, 0.35], [0.05, 0.22], [0.5, 0.5], [0.45, 0.75], [0.1, 0.62], [-0.25, 0.78], [-0.6, 0.55]], 0.01, PIGMENT.moss, 0, null, 0, 1.2, -1.055)
    for (const x of [-1.5, 1.5]) lead.window(x, 1.05, -1.09, 0.42, 0.95, { frame: PIGMENT.timber })

    // III. AI & Automation: an armillary, and a clockwork scribe
    const mind = rooms[2]
    mind.tube(-0.95, 0, 0, 0.3, 0.12, 0.34, PIGMENT.timber, KIND.plank, 8)
    mind.tube(-0.95, 0.34, 0, 0.05, 0.05, 0.3, PIGMENT.brass, KIND.metal, 6)
    for (let s = 0; s < 3; s++) {
        mind.box(1.35, 0.95 + s * 0.42, -0.98, 1.3, 0.04, 0.26, PIGMENT.timber, KIND.plank)
        for (let b = 0; b < 9; b++) mind.box(0.82 + b * 0.125, 0.99 + s * 0.42, -0.97, 0.09, 0.22 + mind.random() * 0.12, 0.18, [PIGMENT.oxblood, PIGMENT.blueDark, PIGMENT.moss, PIGMENT.ochre, "#7c4a5c"][Math.floor(mind.random() * 5)])
    }
    mind.box(1.1, 0, 0.1, 1.0, 0.55, 0.5, PIGMENT.timberPale, KIND.plank)
    mind.at(1.1, 0.55, 0.12, [0.0, 0, 0], () => mind.box(0, 0, 0, 0.5, 0.015, 0.34, PIGMENT.cream))
    mind.tube(1.1, 0.03, -0.42, 0.16, 0.13, 0.72, PIGMENT.brass, KIND.metal, 8)
    mind.ball(1.1, 0.93, -0.42, 0.14, "#d9b566", KIND.metal)
    mind.tube(1.1, 1.05, -0.42, 0.03, 0.03, 0.14, PIGMENT.brass, KIND.metal, 5)
    for (const s of [-1, 1]) mind.ball(1.1 + s * 0.05, 0.95, -0.29, 0.024, "#fff0b0", KIND.metal)
    mind.window(-1.55, 1.05, -1.09, 0.42, 0.95, { frame: PIGMENT.timber })

    const pieces = rooms.map((p, i) => stage.stand(p, { x: BAYS[i], y: FLOOR, z: -2.35, id: ids[i], delay: 0.25 + [0.2, 0, 0.35][i] }))

    // --- parts that work ------------------------------------------------------------
    const lines = new Paper(90)
    lines.tube(0, 0, 0, 0.006, 0.006, 0.01, PIGMENT.iron)
    const sheets = Array.from({ length: 6 }, (_, i) => {
        const p = new Paper(91 + i)
        p.box(0, -0.42, 0, 0.27, 0.4, 0.012, PIGMENT.white)
        for (let l = 0; l < 4; l++) p.box(-0.02 + (l % 2) * 0.02, -0.14 - l * 0.07, 0.01, 0.17, 0.016, 0.006, PIGMENT.ink)
        p.box(0, -0.1, 0.01, 0.17, 0.035, 0.006, i % 2 ? PIGMENT.oxblood : PIGMENT.blueDark)
        return stage.attach(pieces[0], p, -1.15 + i * 0.46, 2.3, 0.5)
    })
    const cord = new Paper(98)
    cord.box(0, 0, 0, 3.7, 0.012, 0.012, PIGMENT.iron)
    stage.attach(pieces[0], cord, 0, 2.3, 0.5)
    const screwPaper = new Paper(99)
    screwPaper.tube(0, 0, 0, 0.05, 0.05, 0.62, PIGMENT.iron, KIND.metal, 8)
    screwPaper.box(0.25, 0.22, 0, 0.6, 0.045, 0.045, PIGMENT.timberPale)
    const screw = stage.attach(pieces[0], screwPaper, -0.45, 1.0, -0.35)
    const platenPaper = new Paper(100)
    platenPaper.box(0, 0, 0, 0.6, 0.12, 0.46, PIGMENT.timber, KIND.plank)
    const platen = stage.attach(pieces[0], platenPaper, -0.45, 0.9, -0.2)

    const crown = new Paper(101)
    crown.tube(0, -0.52, 0, 0.008, 0.008, 0.52, PIGMENT.iron, 0, 4)
    crown.ring(0, -0.56, 0, 0.42, 0.022, PIGMENT.brass, KIND.metal, [Math.PI / 2, 0, 0])
    const candles = []
    for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2
        crown.tube(Math.cos(t) * 0.42, -0.56, Math.sin(t) * 0.42, 0.025, 0.025, 0.12, PIGMENT.cream, 0, 6)
        crown.cone(Math.cos(t) * 0.42, -0.44, Math.sin(t) * 0.42, 0.025, 0.08, "#ffd98a", KIND.metal, 5)
        candles.push([Math.cos(t) * 0.42, 1.95 + FLOOR + 0.32, -2.35 + 0.15 + Math.sin(t) * 0.42, 0.42, "#ffc870", 0.6])
    }
    const chandelier = stage.attach(pieces[1], crown, 0, 2.72, 0.15)

    const armillary = [0, 1, 2, 3, 4, 5].map((i) => {
        const p = new Paper(110 + i)
        const r = 0.66 - i * 0.085
        p.ring(0, 0, 0, r, i ? 0.014 : 0.026, i % 2 ? PIGMENT.brassDark : PIGMENT.brass)
        if (i === 5) p.ball(0, 0, 0, 0.12, "#e8bf62", KIND.metal)
        else p.ball(r, 0, 0, 0.035, ["#a2472f", "#5d7684", "#e9d9a8", "#7d7c42", "#b0572b"][i], KIND.metal)
        const g = stage.attach(pieces[2], p, -0.95, 1.32, 0)
        g.rotation.set(i * 0.5, i * 0.8, 0)
        return g
    })
    const armPaper = new Paper(118)
    armPaper.at(0, 0, 0, [1.35, 0, 0], () => armPaper.tube(0, 0, 0, 0.035, 0.025, 0.46, PIGMENT.brass, KIND.metal, 6))
    armPaper.at(0, 0.1, 0.44, [-0.4, 0, 0.3], () => armPaper.tube(0, -0.12, 0, 0.004, 0.012, 0.34, PIGMENT.cream, 0, 4))
    const scribe = stage.attach(pieces[2], armPaper, 1.24, 0.66, -0.36)
    const wallGears = [[0.0, 1.62, 0.42, 14, 1], [0.0 + 0.62, 1.86, 0.25, 9, -14 / 9]].map(([x, y, r, n, k]) => [stage.attach(pieces[2], gear(r, n, n > 10 ? PIGMENT.brass : "#b0572b", 0.05), x - 0.1, y, -1.0), k])

    // roof train: wheel, shaft, and a meshing pair in each valley
    const shaft = new Paper(120)
    shaft.at(0, 0, 0, [0, 0, Math.PI / 2], () => shaft.tube(0, -7.5, 0, 0.05, 0.05, 15, PIGMENT.iron, KIND.metal, 6))
    const beamPiece = stage.stand(shaft, { y: 3.52, z: -0.98, delay: 0.75, mode: "grow" })
    const train = []
    for (const x of [-7.05, -2.35, 2.35, 7.05]) {
        const big = gear(0.62, 18, PIGMENT.brass)
        const little = gear(0.34, 10, "#a9552f")
        const g1 = stage.attach(beamPiece, big, x, 0.1, 0.12)
        const g2 = stage.attach(beamPiece, little, x + 0.38, 0.99, 0.12)
        g2.rotation.z = 0.12
        train.push([g1, 1], [g2, -1.8])
    }

    // --- wheel house on the river ----------------------------------------------------
    const house = new Paper(122)
    house.box(0, 0, 0, 1.5, 2.6, 1.7, WALL, KIND.stone)
    house.spire(0, 2.6, 0, 1.9, 1.6, "#9b6a48")
    house.window(0.05, 1.75, 0.86, 0.32, 0.5, { frame: TRIM })
    house.chimney(0.45, 2.7, -0.3, 0.9)
    const housePiece = stage.stand(house, { x: -8.15, z: 0.35, delay: 0.4 })
    const wheel = new Paper(123)
    for (const z of [-0.2, 0.2]) {
        wheel.ring(0, 0, z, 1.12, 0.045, PIGMENT.timber, KIND.plank)
        wheel.ring(0, 0, z, 0.86, 0.03, PIGMENT.timber, KIND.plank)
        for (let i = 0; i < 6; i++) wheel.at(0, 0, z, [0, 0, (i / 6) * Math.PI], () => wheel.box(0, -1.1, 0, 0.06, 2.2, 0.05, PIGMENT.timberPale, KIND.plank))
    }
    for (let i = 0; i < 18; i++) wheel.at(0, 0, 0, [0, 0, (i / 18) * Math.PI * 2], () => wheel.box(0, 0.86, 0, 0.04, 0.3, 0.46, PIGMENT.timberPale, KIND.plank))
    const mill = stage.attach(housePiece, wheel, 0.1, 1.05, 1.42)

    // --- the yard ----------------------------------------------------------------------
    const yard = new Paper(124)
    const lamps = []
    for (const x of [-6.6, -2.35, 2.35, 7.1]) lamps.push([x, lampPost(yard, x, 0, 0.55, 0.95), 0.55, 1.1, "#ffc069", 0.6])
    for (const [x, z, c] of [[-3.4, 1.15, PIGMENT.mossDark], [3.6, 0.95, PIGMENT.russet], [4.05, 1.05, PIGMENT.blueDark]]) person(yard, x, 0, z, 0.56, c, { ry: x })
    for (let i = 0; i < 5; i++) yard.tube(6.0 + (i % 3) * 0.32, i > 2 ? 0.36 : 0, 0.0 + (i % 2) * 0.1, 0.14, 0.12, 0.36, i % 2 ? PIGMENT.timberPale : PIGMENT.timber, KIND.plank, 9)
    stage.stand(yard, { delay: 0.55, mode: "rise" })
    const cart = new Paper(125)
    cart.box(0, 0.22, 0, 0.95, 0.06, 0.5, PIGMENT.timberPale, KIND.plank)
    for (const s of [-1, 1]) cart.box(0, 0.28, s * 0.24, 0.95, 0.16, 0.03, PIGMENT.timberPale, KIND.plank)
    cart.at(0.75, 0.26, 0, [0, 0, -0.12], () => cart.box(0, 0, 0, 0.7, 0.03, 0.03, PIGMENT.timber))
    for (let i = 0; i < 9; i++) cart.ball(-0.32 + (i % 5) * 0.16, 0.36 + Math.floor(i / 5) * 0.1, (i % 2) * 0.16 - 0.08, 0.1, ["#d07a2a", "#b0572b", "#cf9433"][i % 3], KIND.foliage)
    const cartPiece = stage.stand(cart, { x: -0.7, z: 1.2, ry: 0.3, delay: 0.5 })
    for (const s of [-1, 1]) stage.attach(cartPiece, wheelOf(0.22, 8, PIGMENT.timber, 0.04), -0.1, 0.22, s * 0.3)

    const green = [[-9, -3.4, 2.4], [8.9, -2.9, 2.6], [9.0, 0.5, 1.7], [-5.4, 4.2, 1.6], [-3.6, 4.5, 1.2], [4.4, 4.75, 1.3], [7.6, 4.7, 1.7], [0.2, 4.7, 1.0], [-9.1, 1.6, 1.2]]
    green.forEach(([x, z, s], i) => {
        const p = new Paper(420 + i)
        if (i === 1) poplar(p, 0, 0, s, autumn(p.random))
        else if (i === 6) pine(p, 0, 0, s)
        else tree(p, 0, 0, s, autumn(p.random))
        bush(p, 0.35, 0.15, 0.32, "#8f7a35")
        stage.stand(p, { x, z, delay: 0.1 + (i % 4) * 0.1, sway: 0.006 })
    })

    // the cat owns the middle roof
    const cat = new Paper(130)
    const C = "#2f2925"
    cat.cut([[-0.16, 0], [0.16, 0], [0.15, 0.2], [0.09, 0.34], [0.13, 0.42], [0.12, 0.53], [0.08, 0.48], [0.02, 0.48], [-0.02, 0.53], [-0.04, 0.4], [-0.02, 0.33], [-0.13, 0.2]], 0.05, C, KIND.plain, "#5a5048", 0, 0, -0.025)
    for (const s of [0, 1]) cat.ball(0.02 + s * 0.065, 0.42, 0.03, 0.012, "#ffd45c", KIND.metal)
    const tailPaper = new Paper(131)
    tailPaper.cut([[0, 0], [0.05, 0.02], [-0.1, -0.24], [-0.05, -0.4], [-0.12, -0.42], [-0.17, -0.22]], 0.035, C, 0, "#5a5048", 0, 0, 0)
    const catSpot = new Group()
    catSpot.position.set(-0.98, 4.02, 1.24)
    pieces[1].mesh.add(catSpot)
    catSpot.add(stage.mesh(cat))
    const tail = stage.mesh(tailPaper)
    tail.position.set(-0.13, 0.04, 0.03)
    catSpot.add(tail)
    const pounce = { t: 0 }
    stage.anchor("cat", 0, 0.45, 0, catSpot)

    flag(stage, pieces[1], 0, H + 2.8, 1.2, PIGMENT.oxblood, 0.55, 0.26)
    river(stage, RIVER)
    stage.reflect([housePiece, ...pieces])
    stage.add(smoke(stage.air, [[-7.7, 3.9, 0.05, 1.1], [3.2, 5.0, -2.6, 0.8]], 10))
    stage.add(glows(stage.air, [
        ...lamps, ...candles,
        ...BAYS.map((x, i) => [x, 1.7, -2.1, 4.4, ["#ff9f45", "#ffb45c", "#ffc67c"][i], 0.42]),
        [5.8, 1.28, -2.62, 0.5, "#fff0b0", 0.6],
        [3.75, 1.65, -2.35, 1.5, "#ffd98a", 0.4],
    ]))
    stage.add(mist(stage.air, [
        [-6, 0.1, -4.9, 14, 3.0, 0.75], [6, 0.1, -5.0, 14, 3.2, 0.75], [0, 2.9, -4.5, 16, 2.6, 0.5],
        [-7, 0.05, 1.2, 10, 0.8, 0.45], [3, 0.05, 2.6, 11, 0.7, 0.45], [-2, 0.05, 4.3, 12, 0.6, 0.4],
    ], 12))
    const flock = birds(stage.air, [[2.5, 6.0, -3.2, 2.2, 10, 0.45]], { size: 0.13 })
    stage.add(flock)
    stage.add(leaves(stage.air, small ? 50 : 120, { box: [9.6, 5.4, 5.2], centre: [0, 0.05, 0], size: 0.085, seed: 13 }))

    stage.tick((t, dt) => {
        mill.rotation.z -= dt * 0.55
        for (const [g, k] of train) g.rotation.z += dt * 0.3 * k
        for (const [g, k] of wallGears) g.rotation.z += dt * 0.5 * k
        sheets.forEach((g, i) => { g.rotation.x = Math.sin(t * 1.3 + i * 0.7) * 0.16 })
        const pull = Math.pow(Math.max(0, Math.sin(t * 0.9)), 2)
        platen.position.y = 0.9 - pull * 0.29
        screw.position.y = 1.02 - pull * 0.24
        screw.rotation.y = -pull * 2.2
        chandelier.rotation.z = Math.sin(t * 0.9) * 0.05
        armillary.forEach((g, i) => { g.rotation.x += dt * (0.25 + i * 0.09); g.rotation.y += dt * (0.4 - i * 0.12) })
        scribe.rotation.y = Math.sin(t * 2.2) * 0.22 + Math.sin(t * 0.5) * 0.2
        scribe.rotation.x = Math.sin(t * 4.4) * 0.03
        tail.rotation.z = Math.sin(t * 1.4) * 0.3 + pounce.t * Math.sin(t * 9) * 0.4
        pounce.t = Math.max(0, pounce.t - dt * 0.5)
        const hop = Math.sin(pounce.t * Math.PI)
        catSpot.position.y = 4.02 + hop * 0.75
        catSpot.rotation.y = hop * 0.9
    })

    ids.forEach((id, i) => stage.anchor(id, BAYS[i], 3.0, -0.9))
    const views = { main: { target: [-0.35, 2.3, -1.2], azimuth: 0.2, tilt: 0.19, w: 18.6, h: 9, wPhone: 8.8 } }
    ids.forEach((id, i) => { views[id] = { target: [BAYS[i], 1.85, -1.6], azimuth: [0.12, 0, -0.12][i], tilt: 0.1, w: 5.2, h: 4.2, wPhone: 4.6 } })

    return { stage, views, actions: { cat: () => { pounce.t = 1 } } }
}
