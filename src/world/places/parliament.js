import { Group } from "three"
import { bush, KIND, Paper, pine, poplar, ridge, tree, autumn } from "../kit"
import { PIGMENT } from "../palette"
import { Stage } from "../stage"
import { birds, glows, leaves, mist, smoke } from "../effects"
import { fallen, field, lane, tufts, wash } from "../textures"
import { flag, lampPost, person, pond, rowingBoat } from "./common"

const STONE = PIGMENT.parliament
const TRIM = "#efe3c6"
const ROOF = "#6b5f58"
const BANK = 0.34

const WATER = [-9.3, 9.3, -1.72, 3.7]

export const ground = {
    title: "The Parliament on the River",
    motto: "in which the reader arrives by water",
    folio: 1,
    paint(ctx) {
        field(ctx, "#a89a68", 0.62, 0.3, 4)
        wash(ctx, [[-9.6, -2], [-3, -1.7], [3, -1.7], [9.6, -2], [9.6, 3.6], [4, 3.9], [-4, 3.9], [-9.6, 3.6]], "#6f8789", 0.9)
        lane(ctx, [[-9.4, 4.35], [-3, 4.45], [3, 4.4], [9.4, 4.3]], 0.42)
        tufts(ctx, 160, 8, [-9, 9, 3.9, 4.8])
        fallen(ctx, 150, 3, [-9, 9, 3.9, 4.85])
    },
}

// repeated pointed bays between slim buttresses
const facade = (p, x0, x1, y, z, h, bays, storeys) => {
    const step = (x1 - x0) / bays
    for (let i = 0; i <= bays; i++) {
        p.box(x0 + i * step, y, z + 0.05, 0.07, h, 0.12, TRIM)
        p.pinnacle(x0 + i * step, y + h, z + 0.05, 0.075, 0.42, TRIM)
    }
    for (let i = 0; i < bays; i++) {
        const cx = x0 + (i + 0.5) * step
        storeys.forEach(([sy, sh]) => p.window(cx, y + sy, z + 0.005, step * 0.46, sh, { frame: "#8a7a5e" }))
    }
    p.box((x0 + x1) / 2, y + h - 0.06, z + 0.04, x1 - x0, 0.06, 0.12, TRIM)
}

const steeple = (p, x, z, w, h, spire, { rooms = 3, roof = ROOF } = {}) => {
    p.box(x, 0, z, w, h, w, STONE, KIND.stone)
    for (let i = 0; i < rooms; i++) {
        const y = 0.35 + (i * (h - 0.5)) / rooms
        p.window(x, y, z + w / 2, w * 0.36, ((h - 0.6) / rooms) * 0.68, { frame: "#8a7a5e" })
        p.window(x + w / 2, y, z, w * 0.36, ((h - 0.6) / rooms) * 0.68, { frame: "#8a7a5e", ry: Math.PI / 2 })
        p.window(x - w / 2, y, z, w * 0.36, ((h - 0.6) / rooms) * 0.68, { frame: "#8a7a5e", ry: -Math.PI / 2 })
        p.box(x, y - 0.1, z, w * 1.1, 0.05, w * 1.1, TRIM)
    }
    p.box(x, h, z, w * 1.16, 0.08, w * 1.16, TRIM)
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.pinnacle(x + sx * w * 0.5, h + 0.02, z + sz * w * 0.5, w * 0.17, spire * 0.42, TRIM)
    p.spire(x, h + 0.08, z, w * 0.88, spire, roof)
    p.tube(x, h + spire, z, 0.012, 0.008, 0.26, PIGMENT.brass, KIND.metal, 4)
}

export const createParliament = (air, small) => {
    const stage = new Stage(air)

    // far bank: Buda hills, then trees
    const far = new Paper(5)
    ridge(far, 0, 18.4, 3.5, "#7c7f68", { trees: 26, seed: 4 })
    stage.stand(far, { z: -5.75, delay: 0 })
    const nearer = new Paper(6)
    ridge(nearer, 0, 18, 1.7, "#8b7c4c", { trees: 30, seed: 11 })
    stage.stand(nearer, { z: -5.2, delay: 0.1 })

    // embankment with its lamps, one for every figure in the ledger
    const quay = new Paper(7)
    quay.box(0, 0, 0, 18.4, BANK, 1.9, PIGMENT.parliamentShade, KIND.stone)
    quay.box(0, BANK, 0.9, 18.4, 0.1, 0.1, TRIM)
    for (let i = -14; i <= 14; i++) quay.box(i * 0.64, BANK + 0.1, 0.9, 0.05, 0.12, 0.05, TRIM)
    quay.box(0, 0, 1.12, 2.6, 0.24, 0.34, TRIM, KIND.stone)
    quay.box(0, 0, 1.36, 3, 0.12, 0.3, TRIM, KIND.stone)
    const lamps = []
    for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 2.35
        const y = lampPost(quay, x, BANK, 0.72, 0.62)
        lamps.push([x, y, -1.93, 0.85, "#ffc069", 0.6])
    }
    const quayPiece = stage.stand(quay, { z: -2.65, delay: 0.1 })

    // the long wings
    const wings = new Paper(8)
    for (const s of [-1, 1]) {
        wings.box(s * 3.95, 0, -0.5, 4.5, 1.62, 1.3, STONE, KIND.stone)
        wings.roof(s * 3.95, 1.62, -0.5, 4.5, 0.86, 1.36, ROOF)
        facade(wings, s > 0 ? 1.75 : -6.15, s > 0 ? 6.15 : -1.75, 0, 0.15, 1.62, 9, [[0.16, 0.5], [0.84, 0.56]])
        for (let i = 0; i < 4; i++) {
            const x = s * (2.35 + i * 1.02)
            wings.gable(x, 1.62, 0.1, 0.42, 0.56, 0.12, TRIM)
            wings.window(x, 1.68, 0.17, 0.12, 0.26)
        }
        steeple(wings, s * 3.95, 0.12, 0.56, 2.3, 1.2, { rooms: 3 })
    }
    const wingPiece = stage.stand(wings, { y: BANK, z: -3.3, delay: 0.3 })

    // end pavilions with their four corner turrets
    const ends = [-1, 1].map((s) => {
        const p = new Paper(9)
        p.box(0, 0, -0.55, 1.7, 2.1, 1.7, STONE, KIND.stone)
        facade(p, -0.85, 0.85, 0, 0.3, 2.1, 3, [[0.16, 0.55], [0.86, 0.5], [1.46, 0.42]])
        p.spire(0, 2.1, -0.55, 1.62, 1.7, ROOF)
        for (const sx of [-1, 1]) for (const sz of [0.3, -1.4]) steeple(p, sx * 0.85, sz, 0.3, 2.5, 0.95, { rooms: 3 })
        return stage.stand(p, { x: s * 7, y: BANK, z: -3.3, delay: 0.42 })
    })

    // central block, twin towers, and the dome above everything
    const centre = new Paper(10)
    centre.box(0, 0, -0.55, 3.4, 2.4, 1.9, STONE, KIND.stone)
    centre.roof(0, 2.4, -0.55, 3.4, 1, 1.96, ROOF)
    facade(centre, -1, 1, 0, 0.4, 2.4, 5, [[0.16, 0.7], [1.1, 0.95]])
    centre.gable(0, 2.4, 0.32, 1.7, 1.2, 0.14, STONE, KIND.stone)
    centre.ring(0, 2.82, 0.42, 0.24, 0.035, TRIM)
    centre.window(0, 2.62, 0.4, 0.38, 0.38, { arch: 0.9 })
    for (const s of [-1, 1]) steeple(centre, s * 1.42, 0.2, 0.58, 3.55, 1.75, { rooms: 5 })
    const centrePiece = stage.stand(centre, { y: BANK, z: -3.2, delay: 0.52 })

    const dome = new Paper(11)
    dome.tube(0, 0, 0, 1.34, 1.3, 1.05, STONE, KIND.stone, 16)
    dome.tube(0, 1.05, 0, 1.42, 1.42, 0.08, TRIM, 0, 16)
    dome.tube(0, 1.1, 0, 1.12, 1.1, 0.62, STONE, KIND.stone, 16)
    for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2 + Math.PI / 16
        dome.pinnacle(Math.sin(t) * 1.38, 0.35, Math.cos(t) * 1.38, 0.12, 1.5, TRIM)
        const w = (i / 16) * Math.PI * 2
        dome.window(Math.sin(w) * 1.32, 0.2, Math.cos(w) * 1.32, 0.22, 0.68, { ry: w, frame: "#8a7a5e" })
        dome.window(Math.sin(w) * 1.115, 1.22, Math.cos(w) * 1.115, 0.17, 0.4, { ry: w, frame: "#8a7a5e" })
    }
    const profile = [[1.16, 1.72], [1.14, 2.0], [1.03, 2.32], [0.83, 2.66], [0.55, 2.94], [0.3, 3.1], [0.22, 3.14]]
    dome.lathe(0, 0, 0, profile, PIGMENT.domeRed, KIND.slate, 16)
    for (let i = 0; i < 16; i++) {
        const t = (i / 16) * Math.PI * 2 + Math.PI / 16
        for (let j = 0; j < profile.length - 2; j++) {
            const [r0, h0] = profile[j]
            const [r1, h1] = profile[j + 1]
            const tilt = Math.atan2(r1 - r0, h1 - h0)
            dome.at(Math.sin(t) * r0, h0, Math.cos(t) * r0, [0, t, 0], () => dome.at(0, 0, 0, [tilt, 0, 0], () => dome.box(0, 0, 0, 0.05, Math.hypot(r1 - r0, h1 - h0) + 0.02, 0.06, TRIM)))
        }
    }
    dome.tube(0, 3.12, 0, 0.25, 0.23, 0.56, STONE, 0, 8)
    for (let i = 0; i < 8; i++) {
        const w = (i / 8) * Math.PI * 2 + Math.PI / 8
        dome.window(Math.sin(w) * 0.232, 3.2, Math.cos(w) * 0.232, 0.1, 0.36, { ry: w })
        dome.pinnacle(Math.sin(w) * 0.29, 3.12, Math.cos(w) * 0.29, 0.05, 0.9, TRIM)
    }
    dome.cone(0, 3.68, 0, 0.3, 1.5, PIGMENT.domeRed, KIND.slate, 8)
    dome.ball(0, 5.2, 0, 0.05, PIGMENT.brass, KIND.metal)
    dome.tube(0, 5.2, 0, 0.014, 0.01, 0.4, PIGMENT.brass, KIND.metal, 4)
    const domePiece = stage.stand(dome, { y: BANK + 2.45, z: -3.85, delay: 0.75, mode: "rise" })

    flag(stage, domePiece, 0, 5.3, 0, PIGMENT.oxblood, 0.55, 0.24)
    for (const s of [0, 1]) flag(stage, ends[s], 0, 3.72, -0.55, s ? PIGMENT.ochre : PIGMENT.oxblood, 0.5, 0.22)

    // water, and the whole building standing on its head in it
    pond(stage, ...WATER)
    stage.reflect([wingPiece, centrePiece, domePiece, quayPiece, ...ends])

    // near bank: the reader's side of the river
    const near = new Paper(12)
    for (let i = 0; i < 46; i++) {
        const x = -9.1 + near.random() * 18.2
        const z = -0.12 + near.random() * 0.25
        const h = 0.18 + near.random() * 0.3
        near.at(x, 0, z, near.random(), () => near.cut([[-0.05, 0], [0.05, 0], [0.012, h], [-0.07, h * 0.8]], 0.012, near.random() < 0.6 ? "#8f8144" : "#b08a3c", KIND.foliage, null))
    }
    stage.stand(near, { z: 3.75, delay: 0.2, sway: 0.05 })
    const willows = [[-8.1, 4.05, 2.7, "#c97c2e"], [-6.7, 4.6, 1.7, "#cf9433"], [8.2, 4.15, 2.5, "#b0572b"], [7.0, 4.65, 1.5, "#d9a94a"]]
    for (const [x, z, s, c] of willows) {
        const t = new Paper(Math.round(x * 10) + 200)
        tree(t, 0, 0, s, c, { layers: 4 })
        bush(t, 0.6, 0.1, 0.5, "#8f7a35")
        stage.stand(t, { x, z, delay: 0.35, sway: 0.006 })
    }
    for (const s of [-1, 1]) {
        const t = new Paper(31 + s)
        for (let i = 0; i < 4; i++) poplar(t, i * 0.34, (i % 2) * 0.2, 1.9 + t.random() * 0.8, autumn(t.random))
        pine(t, 1.5, 0.1, 1.5)
        stage.stand(t, { x: s * 8.75 - 0.5, y: 0, z: -4.45, delay: 0.25, sway: 0.004 })
    }

    // someone stopped here in the fog and has not moved on yet
    const bench = new Paper(13)
    const lampY = lampPost(bench, 0, 0, 0, 1.15)
    person(bench, -0.55, 0, 0.08, 0.56, "#3f4a52", { ry: Math.PI, umbrella: PIGMENT.oxblood })
    bench.box(0.75, 0.2, 0, 0.8, 0.045, 0.22, PIGMENT.timberPale, KIND.plank)
    for (const s of [-1, 1]) bench.box(0.75 + s * 0.32, 0, 0, 0.05, 0.2, 0.2, PIGMENT.iron, KIND.metal)
    bench.at(0.75, 0.3, 0.12, [0.15, 0, 0], () => bench.box(0, 0, 0, 0.8, 0.18, 0.03, PIGMENT.timberPale, KIND.plank))
    stage.stand(bench, { x: -3.1, z: 4.15, delay: 0.55 })
    stage.anchor("stranger", -3.65, 0.62, 4.23)

    // steamer: paddle turning, one long plume
    const steamer = new Group()
    const hull = new Paper(15)
    for (const s of [-1, 1]) hull.cut([[-1.15, 0.3], [-1.0, 0], [0.95, 0], [1.3, 0.36], [0.9, 0.28]], 0.03, "#7a3428", KIND.plank, PIGMENT.cream, 0, 0, s * 0.24 - 0.015)
    hull.box(-0.05, 0.02, 0, 2.05, 0.24, 0.46, "#6a2c22", KIND.plank)
    hull.box(-0.1, 0.26, 0, 1.45, 0.26, 0.38, PIGMENT.white, KIND.plank)
    hull.box(-0.1, 0.52, 0, 1.6, 0.04, 0.5, "#5d6a70")
    for (let i = 0; i < 6; i++) hull.window(-0.66 + i * 0.22, 0.32, 0.192, 0.11, 0.13, { arch: 0 })
    hull.box(0.5, 0.56, 0, 0.3, 0.2, 0.26, PIGMENT.white)
    hull.window(0.5, 0.6, 0.132, 0.16, 0.1, { arch: 0 })
    hull.tube(0.02, 0.54, 0, 0.075, 0.075, 0.62, "#3b3833", 0, 8)
    hull.tube(0.02, 0.98, 0, 0.079, 0.079, 0.09, PIGMENT.oxblood, 0, 8)
    hull.tube(1.02, 0.3, 0, 0.014, 0.01, 0.6, PIGMENT.timber, 0, 4)
    hull.tube(-0.45, 0.0, 0.25, 0.01, 0.01, 0.02, PIGMENT.timber)
    steamer.add(stage.mesh(hull))
    const wheel = new Paper(16)
    for (let i = 0; i < 8; i++) wheel.at(0, 0, 0, [0, 0, (i / 8) * Math.PI * 2], () => wheel.box(0, 0.05, 0, 0.05, 0.19, 0.1, PIGMENT.ochre, KIND.plank))
    wheel.ring(0, 0, 0.02, 0.21, 0.018, PIGMENT.oxblood)
    const paddle = stage.mesh(wheel)
    paddle.position.set(-0.45, 0.22, 0.32)
    steamer.add(paddle)
    const plume = smoke(stage.air, [[0.02, 1.16, 0, 1]], 12)
    steamer.add(plume)
    stage.add(steamer)
    const horn = stage.anchor("steamer", 0, 0.8, 0, steamer)
    horn.userData.puff = 0

    const boats = [0, 1].map((i) => {
        const g = new Group()
        g.add(stage.mesh(rowingBoat(i ? PIGMENT.blue : PIGMENT.timberPale)))
        const oars = new Paper(17)
        for (const s of [-1, 1]) oars.at(0, 0.14, s * 0.14, [s * 1.15, 0, 0], () => { oars.tube(0, 0, 0, 0.012, 0.012, 0.5, PIGMENT.timber, 0, 4); oars.box(0, 0.45, 0, 0.05, 0.16, 0.012, PIGMENT.cream) })
        const o = stage.mesh(oars)
        g.add(o)
        stage.add(g)
        return { g, o }
    })

    // a carriage keeps the quay
    const coach = new Group()
    const body = new Paper(18)
    body.box(0, 0.09, 0, 0.42, 0.2, 0.2, PIGMENT.oxblood)
    body.box(0, 0.29, 0, 0.46, 0.03, 0.24, PIGMENT.iron)
    body.window(-0.09, 0.15, 0.102, 0.1, 0.1, { arch: 0 })
    body.window(0.09, 0.15, 0.102, 0.1, 0.1, { arch: 0 })
    body.cut([[0.32, 0.08], [0.6, 0.08], [0.6, 0.2], [0.68, 0.32], [0.62, 0.34], [0.54, 0.24], [0.32, 0.24]], 0.07, "#6b4a30", 0, PIGMENT.cream, 0, 0, -0.035)
    for (const x of [0.36, 0.42, 0.54, 0.58]) body.box(x, 0, 0, 0.02, 0.1, 0.03, "#54391f")
    for (const x of [-0.14, 0.15]) body.ring(x, 0.08, 0.11, 0.075, 0.014, PIGMENT.iron)
    coach.add(stage.mesh(body))
    stage.add(coach)

    const lightsNear = [[-3.1, lampY, 4.15, 1.3, "#ffc069", 0.75], [-3.1, lampY, 4.15, 3.4, "#ff9d3c", 0.22]]
    stage.add(glows(stage.air, [
        ...lamps, ...lightsNear,
        [0, 4.1, -2.3, 7.5, "#ffb45c", 0.2], [0, 1.4, -2.2, 6, "#ffa94c", 0.2],
        [-7, 1.3, -2.4, 4.4, "#ffa94c", 0.18], [7, 1.3, -2.4, 4.4, "#ffa94c", 0.18],
        [-4, 1.1, -2.3, 4.4, "#ffa94c", 0.15], [4, 1.1, -2.3, 4.4, "#ffa94c", 0.15],
    ]))
    // the fog this chapter is about
    stage.add(mist(stage.air, [
        [-6, 0.1, -1.6, 11, 2.0, 0.75], [5, 0.1, -1.45, 13, 1.7, 0.7], [0, 2.2, -2.2, 12, 2.4, 0.4],
        [9, 3.0, -4.6, 13, 3.2, 0.7], [-8, 2.8, -4.7, 14, 3.4, 0.7], [1, 0.4, -5.1, 14, 3, 0.7],
        [-3, 0.06, 0.6, 9, 0.9, 0.6], [6, 0.06, 1.8, 10, 0.75, 0.5], [-9, 0.06, 2.8, 9, 0.7, 0.45],
        [10, 4.4, -2.4, 10, 1.7, 0.42],
    ], 12))
    const flock = birds(stage.air, [[0, 6.2, -3.4, 2.5, 13, 0.5], [-5.4, 4.6, -3, 1.8, 7, -0.42]], { size: 0.15 })
    stage.add(flock)
    stage.add(leaves(stage.air, small ? 34 : 80, { box: [9.6, 6, 5], centre: [0, 0.1, 0], size: 0.085, seed: 3 }))

    const swim = (group, t, speed, z, x0, phase, dir = 1) => {
        const span = 21
        const x = (((t * speed + phase) % span) + span) % span - span / 2
        group.position.set(dir * x + x0, 0.05 + Math.sin(t * 1.3 + phase) * 0.012, z)
        group.rotation.set(0, dir > 0 ? 0 : Math.PI, Math.sin(t * 0.9 + phase) * 0.025)
        // slip in and out of sight at the page's edge
        const s = Math.min(1, Math.max(0.001, (span / 2 - Math.abs(x)) / 1.1)) * Math.min(1, Math.max(0.001, stage.amount * 3 - 2))
        group.scale.setScalar(s)
    }
    stage.tick((t, dt) => {
        swim(steamer, t, 0.34, 0.7, 0, 12)
        paddle.rotation.z = -t * 2.2
        horn.userData.puff = Math.max(0, horn.userData.puff - dt * 0.35)
        plume.material.uniforms.uPuff.value = horn.userData.puff
        swim(boats[0].g, t, 0.16, 2.35, 0, 7.4)
        swim(boats[1].g, t, 0.13, 3.05, 0, 14, -1)
        boats.forEach(({ o }, i) => { o.rotation.y = Math.sin(t * 1.5 + i) * 0.35; o.rotation.x = Math.sin(t * 1.5 + i + 1.2) * 0.12 })
        swim(coach, t, 0.5, -2.35, 0, 4, -1)
        coach.position.y = BANK + Math.abs(Math.sin(t * 7)) * 0.012
    })

    return {
        stage,
        views: {
            main: { target: [0, 2.95, -1.7], azimuth: -0.17, tilt: 0.1, w: 17, h: 9.6, wPhone: 8.6 },
            page: { target: [0, 1.6, -0.6], azimuth: 0, tilt: 0.42, w: 20, h: 11, wPhone: 12 },
        },
        actions: {
            stranger: () => { flock.material.uniforms.uScatter.value = 1 },
            steamer: () => { horn.userData.puff = 1.6 },
        },
        tide(dt) {
            const u = flock.material.uniforms.uScatter
            u.value = Math.max(0, u.value - dt * 0.16)
        },
    }
}
