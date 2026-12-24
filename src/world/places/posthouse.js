import { Group } from "three"
import { autumn, bush, KIND, Paper, pine, ridge, tree } from "../kit"
import { PIGMENT } from "../palette"
import { Stage } from "../stage"
import { birds, glows, leaves, mist, smoke } from "../effects"
import { fallen, field, lane, tufts, wash } from "../textures"
import { cottage, flag, lampPost, person, river, TRIM, WALL, wheelOf } from "./common"

const RIVER = [[-10, 3.4, 0.8], [-7, 3.5, 0.74], [-3.6, 3.95, 0.72], [0.4, 3.9, 0.75], [4, 3.6, 0.95], [6.6, 3.5, 1.3], [8.2, 3.55, 1.0], [10, 3.8, 0.8]]

export const ground = {
    title: "The Post House at Night",
    motto: "where a letter may be left for the author",
    folio: 5,
    paint(ctx) {
        field(ctx, "#77805c", 0.8, 0.3, 22)
        wash(ctx, [[-7, -4], [0, -4], [1, 0.6], [-6.8, 0.8]], "#b39f73", 0.6)
        lane(ctx, [[-9.4, 1.9], [-5, 1.6], [-1, 1.75], [3, 1.4], [6, 0.4], [9.4, -0.6]], 0.62, "#c5af7f")
        lane(ctx, [[-3.6, 1.6], [-3.5, -0.6]], 0.44, "#c5af7f")
        lane(ctx, [[3.8, 1.2], [4.4, -1.8]], 0.3, "#c5af7f")
        tufts(ctx, 340, 25)
        fallen(ctx, 300, 26)
    },
}

export const createPosthouse = (air, small) => {
    const stage = new Stage(air)

    // The road back: the day's places, very small, on the far hills
    const past = new Paper(170)
    ridge(past, 0, 18.5, 3.7, "#4f5a5c", { trees: 18, seed: 44, pines: true })
    past.at(4.6, 2.0, 0.14, 0, () => {
        past.box(0, 0, 0, 2.3, 0.26, 0.06, "#8f9088")
        past.lathe(0, 0.26, 0, [[0.2, 0], [0.2, 0.16], [0.13, 0.3], [0.03, 0.4], [0, 0.72]], "#7d5a50", 0, 8)
        for (const s of [-1, 1]) for (const [x, h] of [[0.32, 0.72], [1.1, 0.5]]) past.cone(s * x, 0.1, 0, 0.07, h, "#8f9088", 0, 4)
        for (let i = 0; i < 12; i++) past.window(-1.0 + i * 0.18, 0.08, 0.04, 0.045, 0.1)
    })
    stage.stand(past, { z: -5.8, delay: 0 })
    const near = new Paper(171)
    ridge(near, 0, 18.4, 1.9, "#5f6a50", { trees: 34, seed: 52 })
    stage.stand(near, { z: -5.1, delay: 0.1 })

    // --- the post house -----------------------------------------------------------------
    const house = new Paper(172)
    house.at(0, 0, 0, 0, () => cottage(house, 3.5, 1.9, 1.7, 1.55, { bays: 5, storeys: 2, door: 2, dormers: 0, stacks: [-1, 1], roof: "#8a7050", doorColor: PIGMENT.oxblood }))
    house.at(-1.15, 0, 0.75, 0, () => {
        house.box(0, 0, 0, 1.05, 1.95, 0.7, WALL, KIND.stone)
        house.gable(0, 1.95, 0.32, 1.05, 0.95, 0.06, WALL, KIND.stone)
        house.at(0, 1.92, -0.3, Math.PI / 2, () => house.roof(0, 0, 0, 1.4, 0.98, 1.24, "#8a7050", KIND.slate, 0.05))
        house.window(0, 0.28, 0.356, 0.62, 0.72, { arch: 0, frame: PIGMENT.timber, sill: TRIM })
        house.window(0, 1.24, 0.356, 0.4, 0.5, { arch: 0, frame: TRIM, sill: TRIM })
        house.window(0, 2.18, 0.356, 0.16, 0.26, { frame: TRIM })
    })
    // sorting office lean-to
    house.at(2.35, 0, 0.1, 0, () => {
        house.box(0, 0, 0, 1.3, 1.05, 1.3, WALL, KIND.stone)
        house.at(0, 1.02, 0, [0, Math.PI, 0], () => house.roof(0, 0, 0, 1.44, 0.6, 1.5, "#7a6246"))
        house.window(0, 0.24, 0.655, 0.8, 0.52, { arch: 0, frame: PIGMENT.timber, sill: TRIM })
    })
    house.box(0.62, 1.55, 1.15, 0.05, 0.05, 0.66, PIGMENT.iron, KIND.metal)
    const housePiece = stage.stand(house, { x: -3.5, z: -2.1, ry: 0.08, delay: 0.35 })
    const board = new Paper(173)
    board.cut([[-0.3, 0], [0.3, 0], [0.3, -0.42], [0, -0.52], [-0.3, -0.42]], 0.035, "#7a2c22", 0, PIGMENT.brass)
    board.ring(0.02, -0.23, 0.045, 0.1, 0.02, "#e6c069")
    board.at(-0.1, -0.13, 0.045, [0, 0, 1.4], () => board.cone(0, 0, 0, 0.055, 0.17, "#e6c069", KIND.metal, 7))
    const sign = stage.attach(housePiece, board, 0.62, 1.52, 1.4)

    // --- dovecote ------------------------------------------------------------------------
    const cote = new Paper(174)
    cote.tube(0, 0, 0, 0.72, 0.66, 2.1, WALL, KIND.stone, 12)
    cote.cone(0, 2.1, 0, 0.94, 1.05, "#8a7050", KIND.slate, 12)
    cote.tube(0, 3.05, 0, 0.13, 0.13, 0.24, TRIM, 0, 8)
    cote.cone(0, 3.29, 0, 0.18, 0.24, "#8a7050", 0, 8)
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) {
        const t = -0.9 + i * 0.45
        const rr = 0.69 - r * 0.012
        cote.window(Math.sin(t) * rr, 0.95 + r * 0.36, Math.cos(t) * rr, 0.13, 0.19, { ry: t, frame: PIGMENT.timber })
        cote.at(Math.sin(t) * rr, 0.9 + r * 0.36, Math.cos(t) * rr, t, () => cote.box(0, 0, 0.05, 0.19, 0.025, 0.12, PIGMENT.timberPale))
    }
    for (const [t, y] of [[-0.45, 0.93], [0.45, 1.29], [0, 1.65]]) cote.at(Math.sin(t) * 0.76, y, Math.cos(t) * 0.76, t + 1.2, () => cote.cut([[-0.13, 0.03], [-0.02, 0], [0.06, 0.02], [0.09, 0.11], [0.14, 0.12], [0.09, 0.17], [0.04, 0.14], [0, 0.09]], 0.04, PIGMENT.white, 0, PIGMENT.cream, 0, 0, -0.02))
    cote.box(0, 0, 0.68, 0.3, 0.52, 0.06, PIGMENT.timber, KIND.plank)
    stage.stand(cote, { x: 4.6, z: -2.6, delay: 0.45 })

    // --- the letter ------------------------------------------------------------------------
    const letterPaper = new Paper(175)
    letterPaper.box(0, 0, 0, 2.1, 1.35, 0.035, "#f1e3c2", KIND.metal)
    letterPaper.cut([[-1.05, 0], [1.05, 0], [0, -0.82]], 0.016, "#e3cfa2", KIND.metal, PIGMENT.cream, 0, 1.35, 0.02)
    for (const s of [-1, 1]) letterPaper.cut([[s * -1.05, 0], [0, 0.62], [0, 0.6], [s * -1.03, -0.0]], 0.004, PIGMENT.brassDark, 0, null, 0, 0, 0.018)
    letterPaper.at(0, 0.56, 0.035, [Math.PI / 2, 0, 0], () => { letterPaper.tube(0, 0, 0, 0.21, 0.185, 0.05, PIGMENT.oxblood, KIND.metal, 14); letterPaper.tube(0, 0.05, 0, 0.13, 0.125, 0.014, "#a8402f", KIND.metal, 12) })
    letterPaper.at(0, 0.56, 0.105, 0, () => { letterPaper.box(-0.035, -0.06, 0, 0.022, 0.12, 0.012, "#5f1d15"); letterPaper.box(0.035, -0.06, 0, 0.022, 0.12, 0.012, "#5f1d15"); letterPaper.at(0, 0, 0, [0, 0, 0.55], () => letterPaper.box(0, -0.06, 0, 0.02, 0.125, 0.012, "#5f1d15")) })
    const letter = new Group()
    const letterSheet = stage.mesh(letterPaper)
    letter.add(letterSheet)
    stage.add(letter)

    const props = new Paper(176)
    const lamps = []
    for (const [x, z, h] of [[-1.05, 0.55, 1.2], [-6.6, 0.7, 1.05], [5.6, 0.75, 1.05], [1.95, 2.45, 1.0], [8.4, -0.9, 0.9]]) lamps.push([x, lampPost(props, x, 0, z, h), z, 1.6, "#ffbb5e", 0.85], [x, h * 0.8, z, 4.2, "#ff9a3a", 0.16])
    // pillar box
    props.tube(-1.55, 0, 0.35, 0.19, 0.17, 0.72, "#9c2f22", KIND.metal, 12)
    props.tube(-1.55, 0.72, 0.35, 0.21, 0.21, 0.05, "#7a2218", KIND.metal, 12)
    props.cone(-1.55, 0.77, 0.35, 0.2, 0.1, "#9c2f22", KIND.metal, 12)
    props.box(-1.55, 0.56, 0.53, 0.18, 0.03, 0.03, PIGMENT.ink, KIND.metal)
    person(props, -2.1, 0, 0.5, 0.74, "#3c5261", { hat: PIGMENT.oxblood, ry: 0.5 })
    for (const [x, z, s] of [[-5.7, -0.15, 0.4], [-5.35, 0.02, 0.32], [-5.55, -0.1, 0.24]]) props.box(x, s < 0.3 ? 0.4 : 0, z, s, s, s * 0.8, s > 0.35 ? PIGMENT.timberPale : "#b89a68", KIND.plank)
    for (const [x0, z0, x1, z1] of [[-9, 0.7, -7.3, 0.6], [2.4, -0.5, 3.6, -0.75], [6.0, -2.0, 8.8, -2.4]]) {
        const l = Math.hypot(x1 - x0, z1 - z0)
        props.at((x0 + x1) / 2, 0, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0), () => props.box(0, 0, 0, l, 0.24, 0.12, PIGMENT.limestoneDark, KIND.stone))
    }
    stage.stand(props, { delay: 0.5, mode: "rise" })

    // --- mail coach, breathing in the cold ----------------------------------------------------
    const coach = new Paper(177)
    coach.box(0, 0.3, 0, 1.05, 0.52, 0.56, "#7a2c22")
    coach.box(0, 0.82, 0, 1.16, 0.05, 0.64, PIGMENT.iron)
    coach.box(0, 0.3, 0.29, 1.05, 0.05, 0.02, PIGMENT.brass, KIND.metal)
    coach.window(-0.26, 0.46, 0.284, 0.24, 0.26, { arch: 0, frame: PIGMENT.brass })
    coach.window(0.26, 0.46, 0.284, 0.24, 0.26, { arch: 0, frame: PIGMENT.brass })
    for (const [x, s] of [[-0.32, 0.26], [0.02, 0.2], [0.3, 0.16]]) coach.box(x, 0.87, 0, s * 1.3, s, 0.4, "#b89a68", KIND.plank)
    coach.box(0.72, 0.42, 0, 0.32, 0.06, 0.5, PIGMENT.timber, KIND.plank)
    person(coach, 0.7, 0.48, 0, 0.62, "#3f4a52")
    coach.box(1.2, 0.32, 0, 0.9, 0.03, 0.03, PIGMENT.timber)
    for (const s of [-1, 1]) coach.cut([[-0.5, 0.3], [-0.42, 0], [-0.34, 0], [-0.3, 0.32], [0.2, 0.32], [0.26, 0], [0.34, 0], [0.34, 0.38], [0.48, 0.72], [0.68, 0.66], [0.72, 0.76], [0.52, 0.92], [0.42, 0.9], [0.22, 0.66], [-0.4, 0.66], [-0.52, 0.5]], 0.11, s > 0 ? "#6f4d31" : "#8d6b45", 0, PIGMENT.cream, 1.62, 0, s * 0.17 - 0.055)
    const coachPiece = stage.stand(coach, { x: 0.9, z: 1.25, ry: 0.12, delay: 0.6 })
    for (const [x, r] of [[-0.36, 0.3], [0.42, 0.22]]) for (const s of [-1, 1]) stage.attach(coachPiece, wheelOf(r, 10, PIGMENT.ochre, 0.045), x, r, s * 0.34)
    lamps.push([1.45, 0.72, 1.55, 0.9, "#ffc870", 0.7])

    // --- trees, and an owl awake in one of them --------------------------------------------------
    const wood = [[-8.7, -2.8, 2.8, 0], [-7.4, -3.9, 2.4, 0], [-0.4, -4.2, 2.5, 1], [2.1, -3.9, 2.2, 0], [7.2, -3.8, 2.8, 0], [8.8, -2.9, 2.2, 0], [-8.9, 2.0, 1.7, 0], [-8.0, 4.75, 1.4, 0], [-4.8, 4.9, 1.1, 0], [2.0, 4.85, 1.2, 0], [9.0, 1.9, 1.9, 0]]
    wood.forEach(([x, z, s, bare], i) => {
        const p = new Paper(520 + i)
        if (i % 4 === 1) pine(p, 0, 0, s, "#46584e")
        else tree(p, 0, 0, s, autumn(p.random), { bare })
        bush(p, 0.4, 0.15, 0.34, "#7a7038")
        stage.stand(p, { x, z, delay: 0.1 + (i % 4) * 0.1, sway: 0.005 })
    })
    const oak = new Paper(540)
    oak.tube(0, 0, 0, 0.2, 0.09, 2.7, PIGMENT.timber, KIND.plank, 8)
    for (const [y, t, tilt, l] of [[1.5, 0, 1.05, 1.5], [1.9, 3.1, 0.8, 1.25], [2.3, 1.2, 0.5, 1.1], [2.5, 4.2, 0.45, 1.0]]) oak.at(0, y, 0, [0, t, -tilt], () => { oak.tube(0, 0, 0, 0.075, 0.025, l, PIGMENT.timber, KIND.plank, 6); oak.at(0, l * 0.6, 0, [0.5, 0, 0.4], () => oak.tube(0, 0, 0, 0.03, 0.01, l * 0.55, PIGMENT.timber, 0, 4)) })
    const oakPiece = stage.stand(oak, { x: 6.75, z: 0.9, delay: 0.4 })
    const owlPaper = new Paper(541)
    owlPaper.lathe(0, 0, 0, [[0.05, 0], [0.14, 0.05], [0.16, 0.17], [0.13, 0.29], [0.12, 0.31]], "#8d6b45", KIND.foliage, 9)
    const owl = stage.attach(oakPiece, owlPaper, 0.72, 1.92, 0)
    const headPaper = new Paper(542)
    headPaper.ball(0, 0.08, 0, 0.14, "#9c7a50", KIND.foliage)
    for (const s of [-1, 1]) {
        headPaper.cone(s * 0.085, 0.16, 0, 0.035, 0.1, "#7a5a38", 0, 4)
        headPaper.at(s * 0.055, 0.09, 0.115, [Math.PI / 2, 0, 0], () => { headPaper.tube(0, 0, 0, 0.05, 0.05, 0.02, "#f0dcae", KIND.metal, 10); headPaper.tube(0, 0.02, 0, 0.034, 0.034, 0.012, "#ffc94a", KIND.metal, 10); headPaper.tube(0, 0.032, 0, 0.016, 0.016, 0.008, PIGMENT.ink, KIND.metal, 8) })
    }
    headPaper.at(0, 0.04, 0.15, [2.6, 0, 0], () => headPaper.cone(0, 0, 0, 0.022, 0.06, PIGMENT.iron, KIND.metal, 4))
    const head = new Group()
    head.position.y = 0.3
    head.add(stage.mesh(headPaper))
    owl.add(head)
    const watch = { t: 0 }
    stage.anchor("owl", 0, 0.3, 0.1, owl)

    flag(stage, housePiece, -1.61, 4.2, 0, PIGMENT.oxblood, 0.4, 0.2)
    river(stage, RIVER)
    stage.reflect([housePiece, coachPiece])
    stage.add(smoke(stage.air, [[-5.1, 4.35, -2.0, 1.1], [-1.95, 4.35, -2.3, 0.9]], 11, "#aeb2b8"))
    stage.add(smoke(stage.air, [[3.25, 0.72, 1.0, 0.28]], 5, "#cfd4da"))
    stage.add(glows(stage.air, [
        ...lamps,
        [-4.6, 0.85, -1.0, 3.2, "#ff9f45", 0.4], [-1.3, 0.6, -1.4, 2.4, "#ff9f45", 0.34], [-3.4, 1.6, -1.1, 4.6, "#ff9a3a", 0.2],
        [4.6, 1.3, -1.8, 2.4, "#ffb45c", 0.28], [4.6, 3.1, -5.5, 2.6, "#ffb45c", 0.24],
    ]))
    const fireflies = Array.from({ length: small ? 12 : 26 }, (_, i) => [-8 + ((i * 7.3) % 16), 0.25 + ((i * 1.7) % 1.3), 2.2 + ((i * 3.1) % 2.6), 0.16, "#ffe28a", 0.9])
    const sparks = glows(stage.air, fireflies)
    stage.add(sparks)
    stage.add(mist(stage.air, [
        [-6, 0.1, -4.2, 13, 2.4, 0.7], [5, 0.1, -4.3, 14, 2.5, 0.7], [0, 1.9, -5.0, 16, 2.6, 0.6],
        [-7, 0.05, 1.0, 10, 0.75, 0.45], [4, 0.05, 2.3, 11, 0.8, 0.5], [-1, 0.05, 3.7, 12, 0.7, 0.55],
    ], 12))
    const doves = birds(stage.air, [[4.4, 3.4, -2.2, 1.3, 7, 0.55]], { color: "#e9e6dd", size: 0.14 })
    stage.add(doves)
    stage.add(leaves(stage.air, small ? 30 : 70, { box: [9.6, 5, 5.2], centre: [0, 0.05, 0], size: 0.08, seed: 29 }))

    const post = { t: 0 }
    stage.tick((t, dt) => {
        sign.rotation.x = Math.sin(t * 1.2) * 0.14
        head.rotation.y = Math.sin(t * 0.35) * 0.9 * (watch.t > 0 ? 0 : 1) + watch.t * Math.PI * 2
        owl.position.y = 1.92 + Math.sin(Math.min(1, watch.t * 2) * Math.PI) * 0.06
        watch.t = Math.max(0, watch.t - dt * 0.6)
        sparks.position.set(Math.sin(t * 0.3) * 0.4, Math.sin(t * 0.7) * 0.12, Math.cos(t * 0.23) * 0.3)
        // The letter waits over the lane; once sent, it goes up with the doves.
        post.t = Math.max(0, post.t - dt * 0.16)
        const gone = post.t > 0 ? 1 - post.t : 0
        const lift = gone * gone
        const k = Math.max(0.001, stage.air.uOpen.value) * (gone > 0.92 ? 0.001 : 1 - gone * 0.85)
        letter.scale.setScalar(k * 1.02)
        letter.position.set(4.5 + lift * 3 - Math.sin(gone * 5) * 1.2, 0.62 + Math.sin(t * 0.8) * 0.07 + lift * 6.5, 1.5 - lift * 5)
        letter.rotation.set(-0.1 + Math.sin(t * 0.7) * 0.03, -0.22 + Math.sin(t * 0.5) * 0.05 + gone * 4, 0.05 + Math.sin(t * 0.6) * 0.03 + gone * 0.5)
        doves.material.uniforms.uScatter.value = Math.sin(gone * Math.PI) * 1.2
    })

    return {
        stage,
        views: {
            main: { target: [0, 2.2, -0.9], azimuth: -0.12, tilt: 0.14, w: 17.6, h: 8.8, wPhone: 8.6 },
        },
        actions: {
            owl: () => { watch.t = 1 },
            posted: () => { post.t = 1 },
        },
    }
}
