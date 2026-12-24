import { Group } from "three"
import { autumn, bush, KIND, Paper, pine, poplar, ridge, samplePath, tree, walker } from "../kit"
import { PIGMENT } from "../palette"
import { Stage } from "../stage"
import { birds, glows, leaves, mist, smoke } from "../effects"
import { fallen, field, lane, tufts, wash } from "../textures"
import { cottage, flag, lampPost, person, river, ROOF, TRIM, WALL, wheelOf } from "./common"

export const RIVER = [[-10, -0.7, 0.62], [-7.6, -0.55, 0.62], [-5.2, -0.45, 0.6], [-3.2, 0.25, 0.62], [-1.6, 1.7, 0.66], [0.6, 3.1, 0.7], [3.6, 3.75, 0.72], [7, 4.05, 0.74], [10, 4.3, 0.76]]
export const ROAD = [[-7.2, -1.95], [-3.6, -2.15], [0.4, -2.1], [4.2, -1.9], [7.9, -1.75], [9, -0.4], [8.5, 1.9], [6.6, 2.75], [4.4, 2.35], [2.9, 1.95], [0.9, 1.35], [-0.6, 0.0], [-3.0, -1.35], [-6.4, -1.5]]

// Where each project lives. Ids are filled from src/data/projects.js, in order.
export const PLOTS = [
    { x: -5.6, z: 2.55, ry: 0.22 }, // tiltyard, across the river
    { x: 4.5, z: -3.55, ry: -0.08 }, // manor
    { x: -6.3, z: -3.35, ry: 0.16 }, // coaching inn
    { x: -0.9, z: -3.75, ry: 0.04 }, // church
    { x: 3.0, z: 0.35, ry: -0.12 }, // painters' house
    { x: 6.95, z: 0.55, ry: -0.3 }, // omnibus halt
]

export const ground = {
    title: "The Village of Works",
    motto: "six houses, each with its light on",
    folio: 2,
    paint(ctx) {
        field(ctx, "#a7a05a", 0.78, 0.3, 7)
        wash(ctx, [[-9.2, 1], [-3, 1.6], [-1, 3.4], [2, 4.6], [-9.2, 4.8]], "#b99a45", 0.45)
        wash(ctx, [[1, -5.8], [9.2, -5.8], [9.2, -2.6], [1.4, -2.8]], "#8d9450", 0.45)
        wash(ctx, [[-9, -5.8], [-3, -5.8], [-3.4, -2.6], [-9, -2.6]], "#c0953f", 0.35)
        // ploughed strips on the far fields
        ctx.save()
        ctx.strokeStyle = "rgba(92,62,24,0.35)"
        ctx.lineWidth = 0.03
        for (let i = 0; i < 16; i++) {
            ctx.beginPath()
            ctx.moveTo(-9 + i * 0.22, 4.7)
            ctx.quadraticCurveTo(-8.4 + i * 0.2, 4, -8.8 + i * 0.25, 3.5)
            ctx.stroke()
        }
        ctx.restore()
        lane(ctx, samplePath(ROAD, 140, true), 0.46, "#dcc493", true)
        lane(ctx, [[-1.4, 0.35], [-2.55, 1.35], [-3.6, 2.6], [-4.6, 3.6], [-9.2, 3.9]], 0.3)
        lane(ctx, [[-0.9, -3.1], [-0.8, -2.1]], 0.3)
        lane(ctx, [[4.4, -2.8], [4.3, -1.9]], 0.36)
        tufts(ctx, 420, 5)
        fallen(ctx, 380, 6)
    },
}

export const createVillage = (air, small, ids) => {
    const stage = new Stage(air)
    const plot = (i, paper, delay) => stage.stand(paper, { ...PLOTS[i], id: ids[i], delay })
    const chimneys = []
    const lights = []
    const spin = []

    // --- hills and woods behind --------------------------------------------------
    const hillA = new Paper(40)
    ridge(hillA, 0, 18.6, 3.0, "#8f9468", { trees: 34, seed: 6 })
    stage.stand(hillA, { z: -5.85, delay: 0 })
    const hillB = new Paper(41)
    ridge(hillB, 0, 18.4, 1.75, "#a99a52", { trees: 40, seed: 15 })
    stage.stand(hillB, { z: -5.35, delay: 0.08 })

    // --- 1. One Versus One: the tiltyard, two riders for ever about to meet -------
    const tilt = new Paper(50)
    tilt.box(0, 0, 0, 3.0, 0.34, 0.06, PIGMENT.white, KIND.plank)
    for (let i = 0; i < 12; i++) tilt.box(-1.375 + i * 0.25, 0.0, 0.035, 0.125, 0.34, 0.01, i % 2 ? PIGMENT.oxblood : PIGMENT.blue)
    for (const s of [-1, 1]) {
        const c = s < 0 ? PIGMENT.oxblood : PIGMENT.blue
        tilt.at(s * 1.5, 0, -0.78, 0, () => {
            const n = 10
            for (let i = 0; i < n; i++) {
                const a0 = (i / n) * Math.PI * 2
                const a1 = ((i + 1) / n) * Math.PI * 2
                const col = i % 2 ? c : PIGMENT.white
                const r = 0.5
                const P = (a, rr) => [Math.cos(a) * rr, Math.sin(a) * rr]
                const [x0, z0] = P(a0, r)
                const [x1, z1] = P(a1, r)
                const am = (a0 + a1) / 2
                const w = Math.hypot(x1 - x0, z1 - z0)
                tilt.at((x0 + x1) / 2, 0, (z0 + z1) / 2, Math.PI / 2 - am, () => tilt.box(0, 0, 0, w, 0.72, 0.02, col))
                const [e0, f0] = P(a0, r * 1.2)
                const [e1, f1] = P(a1, r * 1.2)
                tilt.at((e0 + e1) / 2, 0.72, (f0 + f1) / 2, Math.PI / 2 - am, () => {
                    const l = Math.hypot(0.62, r * 1.17)
                    tilt.at(0, 0, 0, [-Math.atan2(r * 1.17, 0.62), 0, 0], () => tilt.cut([[-w * 0.6, 0], [w * 0.6, 0], [0, l]], 0.015, col))
                    tilt.cut([[-w * 0.6, 0.02], [w * 0.6, 0.02], [0, -0.13]], 0.015, i % 2 ? PIGMENT.white : c)
                })
            }
            tilt.at(0, 0, 0.5, 0, () => tilt.sheet([[-0.13, 0], [0.13, 0], [0, 0.6]], 0.02, "#ffd9a0", KIND.window, 0.4, 0.6))
        })
    }
    // the stand where the village sits to watch
    for (let i = 0; i < 3; i++) tilt.box(0, 0, -0.75 - i * 0.2, 1.5, 0.16 + i * 0.16, 0.2, PIGMENT.timberPale, KIND.plank)
    for (let i = 0; i < 9; i++) person(tilt, -0.6 + (i % 5) * 0.3, 0.16 + (i % 3) * 0.16, -0.75 - (i % 3) * 0.2, 0.3, [PIGMENT.ochre, PIGMENT.mossDark, PIGMENT.blueDark, PIGMENT.russet][i % 4])
    tilt.box(0, 1.02, -0.95, 1.7, 0.03, 0.8, PIGMENT.ochre)
    for (const x of [-0.8, 0.8]) for (const z of [-0.6, -1.3]) tilt.tube(x, 0, z, 0.02, 0.02, 1.04, PIGMENT.timber, 0, 5)
    for (let i = 0; i < 9; i++) tilt.cut([[-0.09, 0], [0.09, 0], [0, -0.16]], 0.012, i % 2 ? PIGMENT.white : PIGMENT.oxblood, 0, null, -0.72 + i * 0.18, 1.02, -0.56)
    const tiltPiece = plot(0, tilt, 0.55)
    flag(stage, tiltPiece, -1.5, 1.32, -0.78, PIGMENT.oxblood)
    flag(stage, tiltPiece, 1.5, 1.32, -0.78, PIGMENT.blue)
    const riders = [0, 1].map((i) => {
        const c = i ? PIGMENT.blue : PIGMENT.oxblood
        const p = new Paper(51 + i)
        const horse = [[-0.3, 0.2], [-0.26, 0], [-0.2, 0], [-0.18, 0.17], [0.1, 0.17], [0.16, 0], [0.22, 0.02], [0.2, 0.2], [0.27, 0.36], [0.4, 0.33], [0.43, 0.39], [0.31, 0.5], [0.24, 0.5], [0.13, 0.36], [-0.24, 0.36], [-0.36, 0.2]]
        p.cut(horse, 0.07, i ? "#e9e0cc" : "#5f4128", 0, PIGMENT.cream, 0, 0, -0.035)
        p.cut([[-0.24, 0.1], [0.14, 0.1], [0.12, 0.37], [-0.24, 0.37]], 0.1, c, 0, PIGMENT.brass, 0, 0, -0.05)
        p.tube(-0.05, 0.34, 0, 0.06, 0.05, 0.24, "#a9a9a2", KIND.metal, 6)
        p.ball(-0.05, 0.64, 0, 0.055, "#a9a9a2", KIND.metal)
        p.cone(-0.06, 0.67, 0, 0.03, 0.16, c, 0, 5)
        p.at(-0.02, 0.48, 0.07, [0, 0, -1.5], () => p.tube(0, -0.15, 0, 0.014, 0.006, 0.75, PIGMENT.white, 0, 5))
        p.cut([[-0.07, 0.1], [0.07, 0.1], [0.07, 0], [0, -0.09], [-0.07, 0]], 0.02, c, 0, PIGMENT.brass, 0.03, 0.46, 0.06)
        const g = stage.attach(tiltPiece, p)
        return g
    })
    lights.push([-6.9, 0.45, 2.3, 1.2, "#ffb45c", 0.3], [-4.1, 0.45, 2.0, 1.2, "#ffb45c", 0.3])

    // --- 2. Premium Switzerland: the grand manor ----------------------------------
    const manor = new Paper(54)
    manor.at(0, 0, -0.1, 0, () => cottage(manor, 3.3, 1.65, 1.05, 0.95, { bays: 7, storeys: 2, door: 3, stacks: [-1, -0.35, 0.35, 1], roof: "#7f7567" }))
    for (const s of [-1, 1]) {
        manor.at(s * 1.36, 0, 0.5, 0, () => {
            manor.box(0, 0, 0, 0.86, 1.72, 0.5, WALL, KIND.stone)
            manor.gable(0, 1.72, 0.22, 0.86, 0.72, 0.06, WALL, KIND.stone)
            manor.at(0, 1.7, -0.25, Math.PI / 2, () => manor.roof(0, 0, 0, 0.98, 0.74, 1.0, "#7f7567", KIND.slate, 0.045))
            for (const y of [0.24, 0.98]) manor.window(0, y, 0.256, 0.44, 0.5, { arch: 0, frame: TRIM, sill: TRIM })
            manor.window(0, 1.86, 0.256, 0.18, 0.26, { frame: TRIM })
            manor.pinnacle(0, 2.4, 0.22, 0.07, 0.32, TRIM)
        })
    }
    manor.tube(1.98, 0, -0.35, 0.42, 0.4, 2.5, WALL, KIND.stone, 10)
    manor.cone(1.98, 2.5, -0.35, 0.54, 1.25, PIGMENT.domeRed, KIND.slate, 10)
    for (let i = 0; i < 3; i++) manor.window(1.98, 0.5 + i * 0.68, 0.052, 0.17, 0.34, { frame: TRIM })
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
        manor.box(s * (0.42 + i * 0.32), 0, 1.05, 0.24, 0.17, 0.2, PIGMENT.mossDark, KIND.foliage)
        if (i % 2 === 0) manor.cone(s * (0.42 + i * 0.32), 0.17, 1.05, 0.11, 0.36, PIGMENT.pine, KIND.foliage, 7)
    }
    manor.tube(0, 0, 1.55, 0.36, 0.38, 0.1, TRIM, KIND.stone, 12)
    manor.tube(0, 0.1, 1.55, 0.05, 0.04, 0.26, TRIM, 0, 8)
    manor.tube(0, 0.32, 1.55, 0.06, 0.18, 0.06, TRIM, 0, 10)
    const manorPiece = plot(1, manor, 0.35)
    flag(stage, manorPiece, 1.98, 3.7, -0.35, PIGMENT.red, 0.46, 0.24)
    lights.push([4.5, 0.9, -2.8, 3.6, "#ffb45c", 0.24])
    chimneys.push([3.1, 3.35, -3.6], [5.9, 3.35, -3.7])

    // --- 3. My Premium Europe: the coaching inn -----------------------------------
    const inn = new Paper(55)
    inn.at(-0.95, 0, 0, 0, () => cottage(inn, 1.7, 1.3, 1.0, 1.0, { bays: 3, storeys: 2, stacks: [-1], roof: ROOF }))
    inn.at(1.0, 0, 0, 0, () => cottage(inn, 1.5, 1.05, 0.95, 0.95, { bays: 2, storeys: 1, dormers: 2, stacks: [1], roof: "#94784c" }))
    // the arch the coaches use
    inn.cut([[-0.42, 0], [-0.27, 0], [-0.27, 0.52], [-0.16, 0.7], [0, 0.78], [0.16, 0.7], [0.27, 0.52], [0.27, 0], [0.42, 0], [0.42, 1.2], [0, 1.72], [-0.42, 1.2]], 0.16, TRIM, KIND.stone, PIGMENT.cream, 0.1, 0, 0.46)
    inn.sheet([[-0.17, 0], [0.37, 0], [0.37, 0.76], [-0.17, 0.76]], 0.44, "#4a3a28", KIND.plank)
    inn.window(0.1, 0.98, 0.625, 0.16, 0.26, { frame: PIGMENT.timber })
    inn.box(-1.75, 1.25, 0.7, 0.04, 0.04, 0.5, PIGMENT.iron, KIND.metal)
    for (let i = 0; i < 3; i++) inn.tube(-1.5 + i * 0.4, 0, 0.72, 0.09, 0.08, 0.18, i % 2 ? PIGMENT.timberPale : PIGMENT.timber, KIND.plank, 8)
    const innPiece = plot(2, inn, 0.3)
    const sign = new Paper(56)
    sign.cut([[-0.17, 0], [0.17, 0], [0.17, -0.3], [0, -0.42], [-0.17, -0.3]], 0.03, PIGMENT.blueDark, 0, PIGMENT.brass, 0, 0, 0)
    for (let i = 0; i < 12; i++) sign.ball(Math.sin(i / 12 * 6.283) * 0.1, -0.19 + Math.cos(i / 12 * 6.283) * 0.1, 0.034, 0.014, "#f0cf73", KIND.metal)
    const innSign = stage.attach(innPiece, sign, -1.75, 1.22, 0.95)
    const vane = new Paper(57)
    vane.tube(0, 0, 0, 0.012, 0.01, 0.4, PIGMENT.iron, KIND.metal, 4)
    vane.cut([[-0.2, 0], [0.14, 0], [0.14, 0.06], [0.24, -0.01], [0.14, -0.08], [0.14, -0.03], [-0.2, -0.03], [-0.26, 0.07]], 0.015, PIGMENT.brass, KIND.metal, null, 0, 0.36, 0)
    const vanes = [stage.attach(innPiece, vane, -0.95, 2.3, 0)]
    lights.push([-6.4, 0.6, -2.6, 2.8, "#ffb45c", 0.3])
    chimneys.push([-7.95, 2.65, -3.1])

    // --- 4. PastorsLine: the church, its bell, and its messengers -------------------
    const church = new Paper(58)
    church.at(0.55, 0, 0, 0, () => {
        church.box(0.35, 0, 0, 2.1, 1.25, 1.05, WALL, KIND.stone)
        church.roof(0.35, 1.2, 0, 2.25, 0.95, 1.2, "#8b7f6c")
        church.at(1.4, 1.25, 0, Math.PI / 2, () => church.gable(0, 0, 0, 1.05, 0.9, 0.06, WALL, KIND.stone))
        for (let i = 0; i < 4; i++) {
            church.window(-0.36 + i * 0.5, 0.32, 0.53, 0.22, 0.66, { frame: TRIM, tint: ["#ffd9c0", "#e9e2ff", "#fff0c8", "#d8f0e0"][i] })
            church.box(-0.62 + i * 0.5, 0, 0.6, 0.09, 0.95, 0.18, TRIM, KIND.stone)
        }
    })
    church.box(-0.75, 0, 0.05, 0.82, 2.35, 0.82, WALL, KIND.stone)
    for (const y of [0.9, 1.7, 2.3]) church.box(-0.75, y, 0.05, 0.9, 0.06, 0.9, TRIM)
    church.box(-0.75, 0, 0.47, 0.32, 0.56, 0.05, PIGMENT.timber, KIND.plank)
    church.window(-0.75, 1.02, 0.465, 0.26, 0.5, { frame: TRIM, tint: "#ffe2c0" })
    // open belfry
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        church.box(-0.75 + sx * 0.34, 2.36, 0.05 + sz * 0.34, 0.14, 0.62, 0.14, WALL, KIND.stone)
        church.pinnacle(-0.75 + sx * 0.36, 2.98, 0.05 + sz * 0.36, 0.1, 0.55, TRIM)
    }
    church.box(-0.75, 2.94, 0.05, 0.9, 0.07, 0.9, TRIM)
    church.spire(-0.75, 3.0, 0.05, 0.74, 1.85, "#8b7f6c")
    church.tube(-0.75, 4.8, 0.05, 0.012, 0.01, 0.3, PIGMENT.brass, KIND.metal, 4)
    church.box(-0.75, 4.98, 0.05, 0.16, 0.025, 0.02, PIGMENT.brass, KIND.metal)
    for (let i = 0; i < 6; i++) church.at(-1.55 + (i % 3) * 0.22 - 0.3, 0, 0.5 + Math.floor(i / 3) * 0.35, (i % 2) * 0.2, () => church.cut([[-0.07, 0], [0.07, 0], [0.07, 0.17], [0, 0.23], [-0.07, 0.17]], 0.035, "#b9b09a", KIND.plain))
    const churchPiece = plot(3, church, 0.42)
    const bellPaper = new Paper(59)
    bellPaper.lathe(0, 0, 0, [[0.03, 0], [0.09, -0.04], [0.12, -0.18], [0.18, -0.28]], PIGMENT.brass, KIND.metal, 12)
    bellPaper.ball(0, -0.28, 0, 0.035, PIGMENT.iron, KIND.metal)
    const bell = stage.attach(churchPiece, bellPaper, -0.75, 2.9, 0.05)
    stage.anchor("bell", -1.65, 2.75, -3.6)
    lights.push([-0.6, 0.7, -2.9, 2.8, "#ffb45c", 0.26], [-1.65, 2.6, -3.5, 1.2, "#ffc878", 0.4])

    // --- 5. Maler Xpress: the painters' house, half finished -------------------------
    const painters = new Paper(60)
    cottage(painters, 1.9, 1.15, 1.0, 1.0, { bays: 3, storeys: 1, door: 1, dormers: 2, stacks: [1], wall: "#e6d6b4", roof: "#9b6a48", doorColor: "#3f5a4e" })
    const swatches = ["#a2472f", "#cf8f33", "#4f7480", "#6f7f48", "#d8b96a", "#7c4a5c"]
    swatches.forEach((c, i) => painters.box(-0.86 + i * 0.13, 0.1, 0.512, 0.12, 0.78 - Math.abs(2 - i) * 0.09, 0.012, c))
    painters.at(1.0, 0, 0.0, Math.PI / 2, () => {
        for (let i = 0; i < 5; i++) painters.box(-0.4 + i * 0.2, 0.05, 0.0, 0.19, 0.55 + ((i * 7) % 4) * 0.14, 0.015, swatches[(i + 2) % 6])
    })
    painters.at(-0.62, 0, 0.98, [-0.26, 0, 0], () => {
        for (const s of [-1, 1]) painters.box(s * 0.11, 0, 0, 0.03, 1.5, 0.03, PIGMENT.timberPale, KIND.plank)
        for (let i = 1; i < 9; i++) painters.box(0, i * 0.165, 0, 0.22, 0.022, 0.022, PIGMENT.timberPale)
    })
    for (let i = 0; i < 4; i++) {
        painters.tube(0.45 + i * 0.17, 0, 0.78 + (i % 2) * 0.13, 0.06, 0.07, 0.13, "#8f8d86", KIND.metal, 8)
        painters.tube(0.45 + i * 0.17, 0.125, 0.78 + (i % 2) * 0.13, 0.06, 0.06, 0.012, swatches[i], KIND.metal, 8)
    }
    const paintPiece = plot(4, painters, 0.6)
    const painter = new Paper(61)
    person(painter, 0, 0, 0, 0.44, PIGMENT.white, { hat: PIGMENT.ochre, ry: Math.PI })
    painter.at(0.09, 0.26, -0.08, [-1.1, 0, 0], () => { painter.box(0, 0, 0, 0.035, 0.24, 0.035, PIGMENT.white); painter.box(0, 0.24, 0, 0.07, 0.1, 0.03, "#a2472f") })
    const painterMan = stage.attach(paintPiece, painter, -0.62, 0.5, 0.84)
    const bucketPaper = new Paper(62)
    bucketPaper.tube(0, -0.62, 0, 0.004, 0.004, 0.62, PIGMENT.iron, 0, 3)
    bucketPaper.tube(0, -0.76, 0, 0.07, 0.085, 0.14, "#4f7480", KIND.metal, 8)
    const bucket = stage.attach(paintPiece, bucketPaper, -0.95, 1.4, 0.78)
    lights.push([3, 0.5, 1.1, 2.1, "#ffb45c", 0.26])
    chimneys.push([3.85, 2.6, 0.25])

    // --- 6. ZR Bus: the halt where the omnibus calls ----------------------------------
    const halt = new Paper(63)
    halt.at(0, 0, -0.25, 0, () => cottage(halt, 1.7, 1.0, 0.8, 0.75, { bays: 3, storeys: 1, door: 1, stacks: [-1], roof: "#8d5a3a", doorColor: PIGMENT.oxblood }))
    halt.box(0, 0.98, 0.42, 1.9, 0.045, 0.62, "#6b4a30", KIND.plank)
    for (let i = 0; i < 4; i++) halt.tube(-0.84 + i * 0.56, 0, 0.68, 0.025, 0.02, 1.0, PIGMENT.timber, 0, 6)
    for (let i = 0; i < 10; i++) halt.cut([[-0.08, 0], [0.08, 0], [0, -0.1]], 0.012, PIGMENT.cream, 0, null, -0.81 + i * 0.18, 0.98, 0.73)
    halt.box(-0.5, 0.16, 0.45, 0.5, 0.04, 0.16, PIGMENT.timberPale, KIND.plank)
    person(halt, -0.42, 0, 0.62, 0.42, PIGMENT.mossDark)
    person(halt, 0.52, 0, 0.66, 0.36, PIGMENT.russet, { hat: PIGMENT.ochre })
    // clock tower: the next one is coming
    halt.box(1.05, 0, -0.1, 0.42, 1.85, 0.42, TRIM, KIND.stone)
    halt.spire(1.05, 1.85, -0.1, 0.52, 0.6, "#8d5a3a")
    halt.at(1.05, 1.52, 0.115, [Math.PI / 2, 0, 0], () => { halt.tube(0, 0, 0, 0.165, 0.165, 0.02, PIGMENT.brass, KIND.metal, 16); halt.tube(0, 0.01, 0, 0.14, 0.14, 0.02, "#fff1cc", KIND.metal, 16) })
    const haltPiece = plot(5, halt, 0.5)
    const hand = (l, w) => new Paper(2).box(0, -0.01, 0, w, l, 0.008, PIGMENT.ink, KIND.metal)
    const hands = [stage.attach(haltPiece, hand(0.125, 0.012), 1.05, 1.52, 0.155), stage.attach(haltPiece, hand(0.08, 0.018), 1.05, 1.52, 0.15)]
    lights.push([6.9, 0.55, 1.2, 2.2, "#ffb45c", 0.3], [7.8, 1.6, 0.4, 0.8, "#ffe0a0", 0.4])

    // the omnibus itself, on its round
    const bus = new Group()
    const busPaper = new Paper(64)
    busPaper.box(0, 0.12, 0, 0.62, 0.3, 0.28, "#9c3a2c")
    busPaper.box(0, 0.42, 0, 0.68, 0.03, 0.32, PIGMENT.cream)
    for (const s of [-1, 1]) {
        busPaper.at(0, 0, 0, s > 0 ? 0 : Math.PI, () => { for (let i = 0; i < 3; i++) busPaper.window(-0.2 + i * 0.2, 0.22, 0.142, 0.13, 0.14, { arch: 0, frame: PIGMENT.brass }) })
        busPaper.box(0, 0.45, s * 0.15, 0.6, 0.1, 0.012, PIGMENT.ochre)
    }
    for (let i = 0; i < 3; i++) person(busPaper, -0.18 + i * 0.17, 0.45, i % 2 ? 0.05 : -0.05, 0.24, [PIGMENT.blueDark, PIGMENT.mossDark, PIGMENT.russet][i])
    person(busPaper, 0.36, 0.28, 0, 0.28, PIGMENT.iron)
    for (const s of [-1, 1]) {
        busPaper.at(0.75, 0, s * 0.09, 0, () => {
            busPaper.cut([[-0.24, 0.12], [-0.2, 0], [-0.16, 0], [-0.13, 0.15], [0.09, 0.15], [0.12, 0], [0.16, 0], [0.16, 0.18], [0.22, 0.33], [0.32, 0.31], [0.34, 0.36], [0.24, 0.43], [0.19, 0.42], [0.1, 0.31], [-0.18, 0.31]], 0.05, s > 0 ? "#7a573a" : "#93704a", 0, PIGMENT.cream, 0, 0, -0.025)
        })
    }
    busPaper.box(0.5, 0.2, 0, 0.4, 0.015, 0.015, PIGMENT.timber)
    bus.add(stage.mesh(busPaper))
    const wheels = []
    for (const [x, r] of [[-0.2, 0.13], [0.22, 0.1]]) for (const s of [-1, 1]) {
        const w = stage.mesh(wheelOf(r, 8, PIGMENT.ochre, 0.03))
        w.position.set(x, r, s * 0.165)
        bus.add(w)
        wheels.push([w, r])
    }
    stage.add(bus)
    const drive = walker(ROAD)

    // --- the mill, turned by the river ---------------------------------------------
    const mill = new Paper(65)
    cottage(mill, 1.15, 1.45, 0.95, 0.85, { bays: 2, storeys: 2, stacks: [], roof: "#8d7048" })
    mill.box(0.15, 1.1, 0.62, 0.5, 0.4, 0.3, PIGMENT.timberPale, KIND.plank)
    const millPiece = stage.stand(mill, { x: -4.55, z: -1.62, ry: 0.1, delay: 0.38 })
    const wheel = new Paper(66)
    for (const z of [-0.13, 0.13]) {
        wheel.ring(0, 0, z, 0.66, 0.03, PIGMENT.timber, KIND.plank)
        wheel.ring(0, 0, z, 0.5, 0.02, PIGMENT.timber, KIND.plank)
        for (let i = 0; i < 6; i++) wheel.at(0, 0, z, [0, 0, (i / 6) * Math.PI], () => wheel.box(0, -0.66, 0, 0.045, 1.32, 0.035, PIGMENT.timberPale, KIND.plank))
    }
    for (let i = 0; i < 14; i++) wheel.at(0, 0, 0, [0, 0, (i / 14) * Math.PI * 2], () => wheel.box(0, 0.5, 0, 0.03, 0.19, 0.3, PIGMENT.timberPale, KIND.plank))
    spin.push([stage.attach(millPiece, wheel, -0.12, 0.58, 0.86), 0.7])

    // bridge
    const bridge = new Paper(67)
    const arch = [[-1.15, 0], [-0.62, 0], [-0.46, 0.27], [0, 0.42], [0.46, 0.27], [0.62, 0], [1.15, 0], [1.15, 0.2], [0.6, 0.55], [0, 0.72], [-0.6, 0.55], [-1.15, 0.2]]
    for (const z of [-0.24, 0.2]) bridge.cut(arch, 0.05, WALL, KIND.stone, PIGMENT.cream, 0, 0, z)
    for (let i = 0; i < 8; i++) {
        const x = -1 + i * 0.285
        const y = 0.52 - Math.pow(Math.abs(x) / 1.1, 1.7) * 0.42
        bridge.at(x, y, 0, [0, 0, -Math.sign(x) * Math.abs(x) * 0.42], () => bridge.box(0, 0, 0, 0.32, 0.04, 0.42, "#cbb380", KIND.stone))
    }
    stage.stand(bridge, { x: -2.2, z: 0.95, ry: -0.72 + Math.PI / 2, delay: 0.3 })

    // --- trees, walls, sheep, lamps ---------------------------------------------------
    const green = [
        [-8.6, -4.5, 2.1], [-3.4, -4.4, 2.4], [-2.6, -4.9, 1.8], [1.6, -4.7, 2.3], [2.2, -4.2, 1.6], [7.7, -4.3, 2.5], [8.7, -3.6, 1.9],
        [-8.9, 1.6, 1.9], [-8.3, 4.2, 1.7], [-2.5, 4.45, 1.4], [-1.9, 3.75, 1.1], [1.0, -0.4, 1.35], [5.0, 0.5, 1.5], [1.4, 4.5, 1.3], [5.2, 4.95, 1.2], [9.1, 2.9, 1.6], [-8.8, -1.3, 1.3],
    ]
    green.forEach(([x, z, s], i) => {
        const p = new Paper(300 + i)
        if (i % 6 === 3) poplar(p, 0, 0, s * 1.2, autumn(p.random))
        else if (i % 7 === 5) pine(p, 0, 0, s)
        else tree(p, 0, 0, s, autumn(p.random))
        bush(p, 0.35, 0.18, 0.32, "#8f7a35")
        stage.stand(p, { x, z, delay: 0.15 + (i % 5) * 0.09, sway: 0.006 })
    })
    const bits = new Paper(70)
    for (const [x0, z0, x1, z1] of [[-3.2, -3.1, -2.2, -3.1], [0.9, -3.1, 2.3, -3.0], [-8.9, 0.75, -6.8, 0.8], [4.6, 1.2, 5.7, 1.35], [6.5, -2.4, 8.6, -2.5]]) {
        const l = Math.hypot(x1 - x0, z1 - z0)
        bits.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => bits.box(0, 0, 0, l, 0.2, 0.1, PIGMENT.limestoneDark, KIND.stone))
    }
    for (const [x, z] of [[-8.0, 2.4], [-8.5, 2.9], [-7.7, 3.2], [-8.9, 3.4], [6.8, -3.4], [7.3, -3.0]]) {
        bits.at(x, 0, z, bits.random() * 6, () => {
            bits.box(0, 0.09, 0, 0.26, 0.15, 0.14, PIGMENT.white, KIND.foliage)
            bits.box(0.16, 0.14, 0, 0.09, 0.09, 0.08, PIGMENT.iron)
            for (const a of [-0.08, 0.08]) bits.box(a, 0, 0, 0.025, 0.1, 0.08, PIGMENT.iron)
        })
    }
    for (const [x, z] of [[-2.6, -1.8], [1.6, -1.65], [5.8, -1.45], [5.3, 1.95], [1.9, 2.15]]) lights.push([x, lampPost(bits, x, 0, z, 0.68), z, 0.95, "#ffc069", 0.6])
    stage.stand(bits, { delay: 0.45, mode: "rise" })

    // a fox, who would rather not be found
    const fox = new Paper(71)
    const F = "#c0622a"
    fox.cut([[-0.2, 0.12], [-0.17, 0], [-0.13, 0], [-0.1, 0.12], [0.1, 0.12], [0.12, 0], [0.16, 0], [0.17, 0.2], [0.28, 0.24], [0.2, 0.33], [0.19, 0.4], [0.13, 0.33], [0.07, 0.25], [-0.18, 0.24]], 0.05, F, 0, PIGMENT.cream, 0, 0, -0.025)
    fox.cut([[-0.16, 0.22], [-0.36, 0.13], [-0.52, 0.2], [-0.6, 0.32], [-0.44, 0.3], [-0.26, 0.28]], 0.04, F, 0, PIGMENT.cream, 0, 0, -0.02)
    fox.box(0.24, 0.235, 0, 0.06, 0.03, 0.045, PIGMENT.white)
    const foxMesh = new Group()
    foxMesh.add(stage.mesh(fox))
    stage.add(foxMesh)
    const foxState = { run: 0 }
    stage.anchor("fox", -2.75, 0.32, 3.95)

    river(stage, RIVER)
    stage.reflect([millPiece])
    stage.add(smoke(stage.air, chimneys, 9))
    stage.add(glows(stage.air, lights))
    stage.add(mist(stage.air, [
        [-6, 0.1, -4.7, 13, 2.3, 0.7], [5, 0.1, -4.75, 14, 2.5, 0.7], [0, 1.7, -5.1, 15, 2.3, 0.6],
        [-8, 0.05, -0.4, 10, 0.75, 0.6], [4, 0.05, -1.2, 11, 0.7, 0.35], [2, 0.05, 3.6, 11, 0.6, 0.5], [-4, 0.05, 4.4, 10, 0.55, 0.3],
    ], 12))
    const doves = birds(stage.air, [[-1.6, 4.0, -3.4, 1.0, 9, 0.8]], { color: "#f4eddc", size: 0.11 })
    const rooks = birds(stage.air, [[4.8, 4.6, -3.8, 1.8, 8, -0.45]], { size: 0.12, seed: 4 })
    stage.add(doves)
    stage.add(rooks)
    stage.add(leaves(stage.air, small ? 50 : 120, { box: [9.6, 4.6, 5.4], centre: [0, 0.05, -0.4], size: 0.08, seed: 8 }))

    const ring = { force: 0.12 }
    const spot = { x: 0, z: 0, heading: 0 }
    stage.tick((t, dt) => {
        for (const [o, s] of spin) o.rotation.z -= dt * s
        innSign.rotation.x = Math.sin(t * 1.4) * 0.16
        vanes[0].rotation.y = Math.sin(t * 0.21) * 1.1 + Math.sin(t * 0.9) * 0.2
        ring.force = Math.max(0.12, ring.force - dt * 0.12)
        bell.rotation.z = Math.sin(t * 2.6) * ring.force
        doves.material.uniforms.uScatter.value = Math.max(0, (ring.force - 0.12) * 1.4)
        // the riders charge, pass, turn and walk back
        const c = (t * 0.17) % 1
        const run = c < 0.5 ? c * 2 : 2 - c * 2
        const e = run * run * (3 - 2 * run)
        riders.forEach((g, i) => {
            const s = i ? -1 : 1
            const back = c >= 0.5
            g.position.set(s * (-1.35 + e * 2.7), Math.abs(Math.sin(t * (back ? 5 : 11) + i)) * 0.05, s * 0.22)
            g.rotation.y = (i ? Math.PI : 0) + (back ? Math.PI : 0)
        })
        painterMan.position.y = 0.5 + Math.sin(t * 0.5) * 0.09
        painterMan.rotation.z = Math.sin(t * 2.4) * 0.07
        bucket.rotation.z = Math.sin(t * 1.7) * 0.14
        hands[0].rotation.z = -t * 0.35
        hands[1].rotation.z = -t * 0.35 / 12 - 2
        drive(t * 0.017 + 0.2, spot)
        const up = Math.max(0.001, Math.min(1, stage.amount * 4 - 3))
        bus.scale.setScalar(up)
        bus.position.set(spot.x, 0.02 + Math.abs(Math.sin(t * 9)) * 0.008, spot.z)
        let d = spot.heading - bus.rotation.y
        d = Math.atan2(Math.sin(d), Math.cos(d))
        bus.rotation.y += d * Math.min(1, dt * 5)
        for (const [w, r] of wheels) w.rotation.z -= (dt * 0.55) / r
        // fox: peeks out from the trees, or bolts across the field once seen
        foxState.run = Math.max(0, foxState.run - dt * 0.28)
        const peek = Math.max(0, Math.sin(t * 0.45)) * 0.18
        const bolt = foxState.run > 0 ? Math.sin((1 - foxState.run) * Math.PI) : 0
        foxMesh.position.set(-2.95 + peek - bolt * 3.4, 0.02 + (bolt ? Math.abs(Math.sin(t * 13)) * 0.09 : 0), 3.95 + bolt * 0.35)
        foxMesh.rotation.y = foxState.run > 0.5 ? Math.PI : 0
        foxMesh.scale.setScalar(up)
    })

    ids.forEach((id, i) => stage.anchor(id, PLOTS[i].x, [1.75, 3.15, 2.45, 1.5, 2.45, 2.0][i], PLOTS[i].z + (i === 3 ? 0.6 : 0)))

    const views = {
        main: { target: [0, 1.15, -1.1], azimuth: 0.1, tilt: 0.31, w: 18.8, h: 8.6, wPhone: 9.4 },
    }
    const close = [[0.1, 0.2, 5.2, 3.0], [0.12, 0.13, 6.4, 4.4], [0.2, 0.16, 5.4, 3.6], [-0.1, 0.12, 5.4, 5.4], [-0.16, 0.17, 4.6, 3.3], [-0.24, 0.17, 4.6, 3.3]]
    ids.forEach((id, i) => {
        const [azimuth, tilt, w, h] = close[i]
        views[id] = { target: [PLOTS[i].x, h * 0.36, PLOTS[i].z + 0.1], azimuth, tilt, w, h, wPhone: w * 0.85 }
    })

    return {
        stage,
        views,
        actions: {
            bell: () => { ring.force = 1 },
            fox: () => { foxState.run = 1 },
        },
        // a chosen house answers: the bell rings, the rest simply glow
        greet(id) {
            if (id === ids[3]) ring.force = 0.8
        },
    }
}
