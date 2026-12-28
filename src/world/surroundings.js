import { BackSide, BufferAttribute, Color, Group, InstancedMesh, LatheGeometry, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2 } from "three"
import { KIND, Paper, autumn, ridge, shadeOf } from "./kit"
import { paperMaterial } from "./materials"
import { counterFragment, counterVertex, domeFragment, domeVertex } from "./shaders"
import { PIGMENT } from "./palette"
import { seeded } from "./random"
import { mist } from "./effects"

const GROUND = -1.75
// the counter stops here; behind it stand the drawers
const BACK = -12.5
const WALL = -18

export const BELL = "counter-bell"
// seconds after the press at which the bell is struck: ding, ding
export const STRIKES = [0.05, 0.29]

// Seen beyond an open page: hills and great bare trunks, mostly shapes in fog.
const autumnWood = (small) => {
    const random = seeded(21)
    const wood = new Paper(4)
    for (const [z, h, c, s] of [[-58, 11, "#6c6a4c", 3], [-44, 7, "#7a6a42", 8]]) ridge(wood, z, 170, h, c, { base: GROUND, trees: 0, seed: s, depth: 0.4 })
    // great bare trunks, ring after ring
    const trunks = small ? 26 : 44
    for (let i = 0; i < trunks; i++) {
        const side = random() * Math.PI * 1.25 - Math.PI * 1.125
        const far = 25 + Math.pow(random(), 0.8) * 34
        const x = Math.cos(side) * far * 1.15
        const z = Math.sin(side) * far * 0.9 - 2
        if (z > -15 && Math.abs(x) < 23) continue
        const h = 15 + random() * 16
        const r = 0.45 + random() * 0.7
        // the counter hides nothing that stands beside it, so keep the trees behind
        if (z > BACK - 2) continue
        wood.at(x, GROUND, z, random() * 6, () => {
            wood.tube(0, 0, 0, r * 1.7, r, 1.6, "#4b3b2b", KIND.plank, 7)
            wood.tube(0, 1.6, 0, r, r * 0.45, h, "#54422f", KIND.plank, 7)
            for (let b = 0; b < 7; b++) {
                const y = 4 + (b / 7) * (h - 5)
                wood.at(0, y, 0, [0, random() * 6.3, -0.7 - random() * 0.5], () => {
                    const l = 3 + random() * 4
                    wood.tube(0, 0, 0, r * 0.24, 0.05, l, "#54422f", KIND.plank, 5)
                    if (random() < 0.75) wood.at(0, l * 0.72, 0, [0.4, 0, 0.3], () => wood.tube(0, 0, 0, r * 0.1, 0.03, l * 0.6, "#54422f", 0, 4))
                })
            }
            if (random() < 0.7) {
                for (let k = 0; k < 4; k++) {
                    const s = 2.6 + random() * 2.6
                    const pts = Array.from({ length: 22 }, (_, j) => {
                        const t = (j / 22) * Math.PI * 2
                        const b = 1 + 0.16 * Math.abs(Math.sin(t * 5)) + random() * 0.08
                        return [Math.cos(t) * s * b, Math.sin(t) * s * 0.72 * b]
                    })
                    wood.at((random() - 0.5) * 6, h * (0.6 + random() * 0.45), (random() - 0.5) * 4, random() * 3, () => wood.cut(pts, 0.08, shadeOf(autumn(random), 0.8), KIND.foliage, shadeOf(autumn(random), 1.1)))
                }
            }
        })
    }
    return wood.build()
}

// The wall behind the counter: small drawers with brass knobs, bolts of cloth above.
const fittings = () => {
    const p = new Paper(12)
    const random = seeded(17)
    const { mahogany, mahoganyDark } = PIGMENT
    const knobs = []
    const w = 4.4
    const h = 1.9
    const half = 9
    p.box(0, -9, WALL - 1.2, w * half * 2 + 6, 30, 0.6, mahoganyDark, KIND.plank)
    for (let row = 0; row < 4; row++) {
        const y = -4.4 + row * h
        for (let i = -half; i < half; i++) {
            const x = (i + 0.5) * w
            p.box(x, y + 0.1, WALL - 0.4, w - 0.24, h - 0.2, 0.5, mahogany, KIND.plank)
            p.box(x, y + 0.3, WALL - 0.1, w - 0.75, h - 0.6, 0.08, mahogany, KIND.plank)
            for (const s of [-1, 1]) knobs.push([x + s * 0.95, y + h * 0.5, WALL + 0.12])
        }
    }
    const top = -4.4 + 4 * h
    p.box(0, top, WALL, w * half * 2 + 6, 0.3, 1.8, mahogany, KIND.plank)
    for (const row of [0, 1]) {
        const y = top + 0.3 + row * 4.6
        for (let i = -3; i <= 3; i++) p.box(i * 13.2, y, WALL - 0.2, 0.4, 4.4, 1.6, mahogany, KIND.plank)
        p.box(0, y + 4.3, WALL - 0.2, w * half * 2 + 6, 0.3, 1.6, mahogany, KIND.plank)
        for (let i = -3; i < 3; i++) {
            for (let k = 0; k < 4; k++) {
                const r = 0.42 + random() * 0.1
                const cloth = PIGMENT.cloths[Math.floor(random() * PIGMENT.cloths.length)]
                p.at(i * 13.2 + 0.9, y + 0.5 + k * 0.95, WALL - 0.1, [0, 0, -Math.PI / 2], () => p.tube(0, 0, 0, r, r, 10.6 + random() * 1.2, cloth, KIND.plain, 12))
            }
        }
    }
    return { wall: p.build(), knobs }
}

// A brass yardstick let into the counter, for measuring cloth.
const yardstick = () => {
    const p = new Paper(5)
    const { brass, mahoganyDark } = PIGMENT
    const z = 9.6
    p.box(4.9, GROUND, z, 30, 0.014, 0.62, brass, KIND.metal)
    for (let i = 0; i <= 120; i++) {
        const long = i % 10 === 0 ? 0.42 : i % 5 === 0 ? 0.3 : 0.18
        p.box(-9.9 + i * 0.2467, GROUND + 0.004, z - 0.31 + long / 2, 0.028, 0.014, long, mahoganyDark, KIND.plain)
    }
    return p.build()
}

// Paper gives every facet its own flat shade; turned brass has to stay round.
const colored = (g, kind, color) => {
    const n = g.attributes.position.count
    const tint = new Color(color).toArray()
    g.setAttribute("tint", new BufferAttribute(new Float32Array(n * 3).map((_, i) => tint[i % 3]), 3))
    g.setAttribute("kind", new BufferAttribute(new Float32Array(n).fill(kind), 1))
    return g
}

// The counter bell: a wooden foot, and a brass dome and button that move when it is rung.
const createBell = (material) => {
    const dome = Array.from({ length: 13 }, (_, i) => {
        const a = (i / 12) * (Math.PI / 2)
        return [Math.cos(a) * 1.02, 0.42 + Math.sin(a) * 0.86]
    })
    const parts = [
        [KIND.plank, PIGMENT.mahoganyDark, [[1.25, 0], [1.25, 0.13], [1.22, 0.17], [1.1, 0.24], [0.9, 0.28], [0, 0.28]]],
        [KIND.metal, PIGMENT.brass, [[0.96, 0.36], [1.07, 0.35], [1.1, 0.38], [1.07, 0.42], ...dome]],
        [KIND.metal, PIGMENT.brass, [[0.07, 1.2], [0.07, 1.4], [0.16, 1.42], [0.2, 1.5], [0.17, 1.58], [0, 1.62]]],
    ]
    const [foot, cup, button] = parts.map(([kind, color, outline]) => {
        const mesh = new Mesh(colored(new LatheGeometry(outline.map(([r, y]) => new Vector2(r, y)), 48), kind, color), material)
        mesh.userData.id = BELL
        return mesh
    })
    const swing = new Group()
    swing.add(cup, button)
    const root = new Group()
    root.position.set(14.6, GROUND, -1.6)
    root.add(foot, swing)

    let since = Infinity
    return {
        root,
        hot: [foot, cup, button],
        where: (out) => out.copy(root.position).setY(GROUND + 0.8),
        ring() {
            since = 0
        },
        // The button goes down for each strike; the dome shivers and slowly comes to rest.
        update(dt, calm) {
            // by then it moves less than anyone can see
            if (since > 3) return
            since += dt
            let press = 0
            let x = 0
            let z = 0
            for (const strike of STRIKES) {
                const t = since - strike
                press = Math.max(press, t < 0 ? 1 + t / 0.05 : Math.exp(-t * 16))
                if (t < 0 || calm) continue
                const force = 0.06 * Math.exp(-t * 3)
                z += force * Math.sin(t * 36)
                x += force * 0.4 * Math.sin(t * 29)
            }
            button.position.y = -0.1 * press
            swing.rotation.set(x, 0, z)
        },
    }
}

export const createSurroundings = (air, small) => {
    const root = new Group()
    const dome = new Mesh(new SphereGeometry(1, 40, 24), new ShaderMaterial({
        uniforms: air, vertexShader: domeVertex, fragmentShader: domeFragment, side: BackSide, depthWrite: false,
    }))
    dome.frustumCulled = false
    dome.renderOrder = -1
    root.add(dome)

    // The book lies on the counter for the whole visit. The shop is there while it is
    // shut; the wood and its fog belong to the pages and come up as they open.
    const solid = (uniforms, defines = {}) => new ShaderMaterial({ uniforms, defines, vertexShader: counterVertex, fragmentShader: counterFragment })
    const top = new Mesh(new PlaneGeometry(150, 72).rotateX(-Math.PI / 2).translate(0, GROUND, BACK + 36), solid(air, { TOP: 1 }))
    const fixed = solid(air)
    const bell = createBell(fixed)
    root.add(top, new Mesh(yardstick(), fixed), bell.root)

    const shopAir = { ...air, uDensity: { value: 0 } }
    const { wall, knobs } = fittings()
    const dim = solid(shopAir)
    const brass = new InstancedMesh(colored(new SphereGeometry(0.15, 14, 10), KIND.metal, PIGMENT.brass), dim, knobs.length)
    knobs.forEach((at, i) => brass.setMatrixAt(i, new Matrix4().makeTranslation(...at)))
    brass.frustumCulled = false
    const shop = new Group()
    shop.add(new Mesh(wall, dim), brass)
    root.add(shop)

    const woodAir = { ...air, uDensity: { value: 0 } }
    const wood = new Mesh(autumnWood(small), paperMaterial(woodAir))
    const bankAir = { ...air, uOpen: { value: 1 } }
    const banks = mist(bankAir, [
        [-14, GROUND, -14, 26, 6, 0.75], [4, GROUND, -15, 30, 7, 0.75], [18, GROUND, -20, 34, 10, 0.8],
        [-20, GROUND, -26, 40, 13, 0.85], [8, GROUND, -32, 46, 15, 0.85],
    ], 30)
    root.add(wood, banks)

    return {
        root,
        bell,
        // 1 in the shop, 0 in the world of the pages. Whatever is leaving dissolves into the air.
        mood(inShop) {
            shopAir.uDensity.value = air.uDensity.value + (1 - inShop) * 2
            woodAir.uDensity.value = air.uDensity.value + inShop * 2
            bankAir.uOpen.value = 1 - inShop * 1.667
            shop.visible = inShop > 0.001
            wood.visible = banks.visible = inShop < 0.999
        },
    }
}
