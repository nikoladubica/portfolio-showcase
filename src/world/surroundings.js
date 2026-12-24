import { BackSide, Group, InstancedMesh, Matrix4, Mesh, Euler, Quaternion, ShaderMaterial, SphereGeometry, Vector3 } from "three"
import { KIND, Paper, autumn, ridge, shadeOf } from "./kit"
import { paperMaterial } from "./materials"
import { domeFragment, domeVertex } from "./shaders"
import { AUTUMN } from "./palette"
import { seeded } from "./random"
import { glows, leaves, mist } from "./effects"

const GROUND = -1.75

// The autumn wood the book lies in. Mostly it is seen as shapes in fog.
export const createSurroundings = (air, small) => {
    const root = new Group()
    const dome = new Mesh(new SphereGeometry(1, 40, 24), new ShaderMaterial({
        uniforms: air, vertexShader: domeVertex, fragmentShader: domeFragment, side: BackSide, depthWrite: false,
    }))
    dome.frustumCulled = false
    dome.renderOrder = -1
    root.add(dome)

    const random = seeded(21)
    const wood = new Paper(4)
    // forest floor
    wood.at(0, GROUND - 0.1, 0, 0, () => wood.box(0, 0, 0, 220, 0.1, 220, "#6b5a3a", KIND.metal))
    // far hills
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
    const paper = paperMaterial(air)
    root.add(new Mesh(wood.build(), paper))

    // leaves already fallen round the book, big as a hand beside it
    const one = new Paper(6)
    one.cut([[0, -0.6], [0.2, -0.28], [0.44, -0.2], [0.3, 0.06], [0.36, 0.34], [0.14, 0.3], [0, 0.66], [-0.14, 0.3], [-0.36, 0.34], [-0.3, 0.06], [-0.44, -0.2], [-0.2, -0.28]], 0.012, "#ffffff", KIND.foliage, null)
    const batches = AUTUMN.slice(0, 4).map((c, i) => {
        const g = one.build()
        for (let j = 0; j < g.attributes.tint.count; j++) g.attributes.tint.setXYZ(j, ...shadeOf(c, 1).toArray())
        const n = small ? 26 : 60
        const mesh = new InstancedMesh(g, paper, n)
        const m = new Matrix4()
        for (let k = 0; k < n; k++) {
            const t = random() * Math.PI * 2
            const d = 1 + Math.pow(random(), 1.6) * 0.9
            const s = 0.5 + random() * 0.75
            m.compose(
                new Vector3(Math.cos(t) * 12.4 * d, GROUND + 0.04 + i * 0.01, Math.sin(t) * 9.2 * d),
                new Quaternion().setFromEuler(new Euler(-Math.PI / 2 + (random() - 0.5) * 0.35, (random() - 0.5) * 0.35, random() * 6)),
                new Vector3(s, s, s),
            )
            mesh.setMatrixAt(k, m)
        }
        mesh.frustumCulled = false
        root.add(mesh)
        return mesh
    })

    // two lanterns keep the reader company
    const lamp = new Paper(9)
    const lampGlow = []
    for (const [x, z] of [[-13.6, -5.4], [14.2, -3.4]]) {
        lamp.at(x, GROUND, z, 0.4, () => {
            lamp.tube(0, 0, 0, 0.85, 0.75, 0.22, "#3b3833", KIND.metal, 6)
            lamp.tube(0, 0.22, 0, 0.5, 0.5, 1.5, "#ffd48a", KIND.metal, 6)
            for (let i = 0; i < 6; i++) lamp.box(Math.cos((i / 6) * 6.283) * 0.62, 0.22, Math.sin((i / 6) * 6.283) * 0.62, 0.09, 1.5, 0.09, "#3b3833", KIND.metal)
            lamp.cone(0, 1.72, 0, 0.95, 0.75, "#3b3833", KIND.metal, 6)
            lamp.ring(0, 2.75, 0, 0.32, 0.05, "#3b3833")
        })
        lampGlow.push([x, GROUND + 1, z, 7, "#ffb050", 0.5], [x, GROUND + 1, z, 2.6, "#ffd890", 0.7])
    }
    root.add(new Mesh(lamp.build(), paper))
    const open = { ...air, uOpen: { value: 1 } }
    root.add(glows(open, lampGlow))

    const drift = leaves(air, small ? 46 : 110, { box: [17, 13, 12], centre: [0, -1.6, -1], size: 0.2 })
    root.add(drift)
    const bank = (x, y, z, w, h, a) => [x, y, z, w, h, a]
    root.add(mist(open, [
        bank(-14, GROUND, -13, 26, 6, 0.75), bank(4, GROUND, -15, 30, 7, 0.75), bank(18, GROUND, -20, 34, 10, 0.8),
        bank(-20, GROUND, -26, 40, 13, 0.85), bank(8, GROUND, -32, 46, 15, 0.85),
    ], 30))

    return { root, drift, batches }
}
