import { KIND, Paper, ribbon, shadeOf } from "../kit"
import { PIGMENT } from "../palette"
import { BufferAttribute, BufferGeometry, Mesh } from "three"

export const WALL = PIGMENT.limestone
export const TRIM = PIGMENT.limestonePale
export const ROOF = "#a58a5c"

// Turn a ribbon or rectangle into a sheet of river
export const riverMesh = (stage, geometry) => {
    const n = geometry.attributes.position.count
    geometry.setAttribute("tint", new BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    geometry.setAttribute("kind", new BufferAttribute(new Float32Array(n).fill(KIND.water), 1))
    const mesh = new Mesh(geometry, stage.material({ water: true }))
    stage.add(mesh)
    return mesh
}

export const river = (stage, path) => riverMesh(stage, ribbon(path, 0.05))

export const pond = (stage, x0, x1, z0, z1) => {
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array([x0, 0.05, z0, x0, 0.05, z1, x1, 0.05, z0, x1, 0.05, z1]), 3))
    g.setAttribute("normal", new BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3))
    g.setAttribute("uv", new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
    g.setIndex([0, 1, 2, 1, 3, 2])
    return riverMesh(stage, g)
}

// street lamp; returns the height of its light
export const lampPost = (p, x, y, z, h = 1) => {
    p.tube(x, y, z, 0.05, 0.035, 0.12, PIGMENT.iron, KIND.metal, 6)
    p.tube(x, y, z, 0.02, 0.016, h, PIGMENT.iron, KIND.metal, 5)
    p.tube(x, y + h, z, 0.04, 0.062, 0.13, "#ffd68c", KIND.metal, 6)
    p.cone(x, y + h + 0.13, z, 0.085, 0.08, PIGMENT.iron, KIND.metal, 6)
    return y + h + 0.07
}

export const flag = (stage, piece, x, y, z, color, length = 0.42, height = 0.2) => {
    const pole = new Paper(2)
    pole.tube(0, 0, 0, 0.012, 0.008, height * 2.4, PIGMENT.brass, KIND.metal, 4)
    stage.attach(piece, pole, x, y, z)
    const cloth = new Paper(3)
    const n = 6
    for (let i = 0; i < n; i++) {
        const a = (i / n) * length
        const b = ((i + 1) / n) * length
        const f = (s) => height * (1 - (s / length) * 0.35)
        cloth.sheet([[a, -f(a) / 2], [b, -f(b) / 2], [b, f(b) / 2], [a, f(a) / 2]], 0, color, KIND.plain)
    }
    return stage.attach(piece, cloth, x, y + height * 1.85, z, { wave: 0.16 })
}

// little paper people
export const person = (p, x, y, z, h, coat, { hat = PIGMENT.iron, ry = 0, umbrella = null } = {}) => {
    p.at(x, y, z, ry, () => {
        p.tube(0, 0, 0, h * 0.17, h * 0.1, h * 0.62, coat, 0, 7)
        p.ball(0, h * 0.72, 0, h * 0.1, "#e8c9a0")
        p.tube(0, h * 0.78, 0, h * 0.15, h * 0.15, h * 0.025, hat, 0, 8)
        p.tube(0, h * 0.79, 0, h * 0.09, h * 0.08, h * 0.13, hat, 0, 8)
        if (umbrella) {
            p.tube(h * 0.16, h * 0.35, 0.02, h * 0.012, h * 0.012, h * 0.85, PIGMENT.iron, 0, 4)
            p.cone(h * 0.16, h * 1.08, 0.02, h * 0.42, h * 0.22, umbrella, 0, 9)
        }
    })
}

export const rowingBoat = (color = PIGMENT.timberPale) => {
    const p = new Paper(14)
    p.at(0, 0, 0, [Math.PI / 2, 0, 0], () => p.cut([[-0.5, 0], [-0.34, 0.15], [0.3, 0.15], [0.56, 0], [0.3, -0.15], [-0.34, -0.15]], 0.02, PIGMENT.timber, KIND.plank, null, 0, 0, -0.05))
    for (const s of [-1, 1]) {
        p.at(0, 0, 0.14 * s, [s * -0.2, 0, 0], () => p.cut([[-0.46, 0.16], [-0.36, 0], [0.34, 0], [0.56, 0.2], [0.3, 0.14]], 0.02, color, KIND.plank, PIGMENT.cream))
    }
    person(p, -0.05, 0.05, 0, 0.42, "#4a5a62")
    return p
}

const quoins = (p, x, z, h, d = 0.09) => {
    for (let i = 0; i < h / 0.2 - 0.5; i++) p.box(x, i * 0.2, z, i % 2 ? 0.16 : 0.11, 0.15, d, TRIM)
}

// Cotswold cottage: steep roof, gabled dormers, stone-mullioned windows
export const cottage = (p, w, h, d, rh, { bays = 3, storeys = 1, roof = ROOF, wall = WALL, door = null, dormers = 0, stacks = [1], doorColor = PIGMENT.blue } = {}) => {
    p.box(0, 0, 0, w, h, d, wall, KIND.stone)
    p.at(0, h, 0, Math.PI / 2, () => {
        p.gable(0, 0, w / 2 - 0.03, d, rh, 0.06, wall, KIND.stone)
        p.gable(0, 0, -w / 2 + 0.03, d, rh, 0.06, wall, KIND.stone)
    })
    p.roof(0, h - 0.05, 0, w + 0.2, rh + 0.06, d + 0.28, roof)
    p.box(0, h + rh + 0.0, 0, w + 0.22, 0.05, 0.09, shadeOf(roof, 0.75))
    for (const s of [-1, 1]) quoins(p, s * (w / 2 - 0.03), d / 2 + 0.01, h)
    const step = w / bays
    for (let s = 0; s < storeys; s++) {
        const y = 0.24 + (s * h) / storeys
        for (let i = 0; i < bays; i++) {
            const x = -w / 2 + (i + 0.5) * step
            if (s === 0 && i === door) continue
            p.window(x, y, d / 2 + 0.005, Math.min(0.34, step * 0.52), Math.min(0.36, (h / storeys) * 0.46), { arch: 0, frame: TRIM, sill: TRIM })
        }
    }
    if (door !== null) {
        const x = -w / 2 + (door + 0.5) * step
        p.box(x, 0, d / 2 + 0.02, 0.3, 0.54, 0.05, TRIM)
        p.box(x, 0, d / 2 + 0.05, 0.21, 0.46, 0.03, doorColor, KIND.plank)
        p.at(x, 0.56, d / 2 + 0.12, 0, () => p.roof(0, 0, 0, 0.44, 0.13, 0.3, roof, KIND.slate, 0.03))
    }
    for (let i = 0; i < dormers; i++) {
        const x = -w / 2 + ((i + 0.5) * w) / dormers
        p.box(x, h - 0.08, d / 2 - 0.17, 0.46, 0.46, 0.34, wall, KIND.stone)
        p.gable(x, h + 0.38, d / 2 - 0.02, 0.46, 0.36, 0.05, wall, KIND.stone)
        p.at(x, h + 0.36, d / 2 - 0.22, Math.PI / 2, () => p.roof(0, 0, 0, 0.56, 0.38, 0.58, roof, KIND.slate, 0.035))
        p.window(x, h + 0.02, d / 2 + 0.008, 0.24, 0.3, { arch: 0, frame: TRIM })
    }
    for (const s of stacks) p.chimney(s * (w / 2 - 0.14), h + rh * 0.55, 0, rh * 0.45 + 0.42)
}

export const wheelOf = (r, spokes, color, thick = 0.05) => {
    const p = new Paper(3)
    p.ring(0, 0, 0, r, thick * 0.5, color, KIND.plank)
    for (let i = 0; i < spokes; i++) p.at(0, 0, 0, [0, 0, (i / spokes) * Math.PI * 2], () => p.box(0, 0, 0, thick * 0.6, r, thick * 0.6, color, KIND.plank))
    p.at(0, 0, -thick, [Math.PI / 2, 0, 0], () => p.tube(0, 0, 0, thick, thick, thick * 2, PIGMENT.iron, KIND.metal, 8))
    return p
}
