import {
    BoxGeometry, BufferAttribute, BufferGeometry, Color, ConeGeometry, CylinderGeometry, ExtrudeGeometry,
    LatheGeometry, Matrix4, Quaternion, Shape, Vector2, Vector3, Euler, TorusGeometry, SphereGeometry,
} from "three"
import { AUTUMN, PIGMENT } from "./palette"
import { seeded } from "./random"

// What a surface is printed with. The shader draws the detail (see shaders.js).
export const KIND = { plain: 0, stone: 1, slate: 2, plank: 3, foliage: 4, window: 5, print: 6, water: 7, metal: 8, day: 9, leaves: 10 }

const v = new Vector3()
const a = new Vector3()
const b = new Vector3()
const c = new Vector3()
const n = new Vector3()

// Collects many small paper pieces into a single geometry. Everything a building is
// made of is cut, coloured and glued here, then drawn in one call.
export class Paper {
    constructor(seed = 1) {
        this.pos = []
        this.nor = []
        this.tint = []
        this.uvs = []
        this.kinds = []
        this.matrix = new Matrix4()
        this.random = seeded(seed)
    }

    // Run fn with everything it builds moved to x, y, z and turned by ry.
    at(x, y, z, ry, fn, s = 1) {
        const before = this.matrix.clone()
        this.matrix.multiply(
            new Matrix4().compose(
                new Vector3(x, y, z),
                new Quaternion().setFromEuler(Array.isArray(ry) ? new Euler(...ry) : new Euler(0, ry, 0)),
                typeof s === "number" ? new Vector3(s, s, s) : new Vector3(...s),
            ),
        )
        fn(this)
        this.matrix.copy(before)
        return this
    }

    geo(geometry, color, kind = 0, edge = null) {
        const g = geometry.index ? geometry.toNonIndexed() : geometry
        const p = g.attributes.position
        const uv = g.attributes.uv
        const local = g.attributes.normal
        const face = new Color(color)
        const side = edge ? new Color(edge) : face
        const code = kind + this.random() * 0.9
        const flip = this.matrix.determinant() < 0
        for (let i = 0; i < p.count; i += 3) {
            a.fromBufferAttribute(p, i).applyMatrix4(this.matrix)
            b.fromBufferAttribute(p, i + 1).applyMatrix4(this.matrix)
            c.fromBufferAttribute(p, i + 2).applyMatrix4(this.matrix)
            n.copy(b).sub(a).cross(v.copy(c).sub(a)).normalize()
            if (flip) n.negate()
            const cutEdge = edge && Math.abs(local.getZ(i)) < 0.5
            const t = cutEdge ? side : face
            for (const [q, j] of [[a, i], [b, i + 1], [c, i + 2]]) {
                this.pos.push(q.x, q.y, q.z)
                this.nor.push(n.x, n.y, n.z)
                this.tint.push(t.r, t.g, t.b)
                this.uvs.push(uv ? uv.getX(j) : 0, uv ? uv.getY(j) : 0)
                this.kinds.push(cutEdge ? 0 : code)
            }
        }
        geometry.dispose()
        if (g !== geometry) g.dispose()
        return this
    }

    // y is always the foot of the piece, not its middle
    box(x, y, z, w, h, d, color, kind = 0) {
        return this.geo(new BoxGeometry(w, h, d).translate(x, y + h / 2, z), color, kind)
    }

    tube(x, y, z, r1, r2, h, color, kind = 0, sides = 8) {
        return this.geo(new CylinderGeometry(r2, r1, h, sides).translate(x, y + h / 2, z), color, kind)
    }

    cone(x, y, z, r, h, color, kind = 0, sides = 8) {
        const g = new ConeGeometry(r, h, sides)
        if (sides === 4) g.rotateY(Math.PI / 4)
        return this.geo(g.translate(x, y + h / 2, z), color, kind)
    }

    // four-sided roof over a w wide, square tower
    spire(x, y, z, w, h, color, kind = KIND.slate) {
        return this.cone(x, y, z, (w / 2) * Math.SQRT2, h, color, kind, 4)
    }

    ball(x, y, z, r, color, kind = 0) {
        return this.geo(new SphereGeometry(r, 8, 6).translate(x, y, z), color, kind)
    }

    ring(x, y, z, r, thick, color, kind = KIND.metal, rot = [0, 0, 0]) {
        const g = new TorusGeometry(r, thick, 5, 28)
        g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
        return this.geo(g.translate(x, y, z), color, kind)
    }

    lathe(x, y, z, profile, color, kind = 0, sides = 16) {
        return this.geo(new LatheGeometry(profile.map(([r, h]) => new Vector2(r, h)), sides).translate(x, y, z), color, kind)
    }

    // pitched roof, ridge along x
    roof(x, y, z, w, h, d, color, kind = KIND.slate, thick = 0.07) {
        const half = d / 2
        const len = Math.hypot(half, h)
        const tilt = Math.atan2(h, half)
        for (const s of [1, -1]) {
            const g = new BoxGeometry(w, thick, len)
            g.translate(0, thick / 2, 0).rotateX(s * tilt).translate(x, y + h / 2, z + (s * half) / 2)
            this.geo(g, color, kind)
        }
        return this
    }

    // the triangular wall under a roof, facing z
    gable(x, y, z, w, h, d, color, kind = 0) {
        return this.cut([[-w / 2, 0], [w / 2, 0], [0, h]], d, color, kind, null, x, y, z - d / 2)
    }

    // A sheet cut to an outline, with its thickness showing cream at the edge.
    cut(points, depth, color, kind = 0, edge = PIGMENT.cream, x = 0, y = 0, z = 0) {
        const shape = points instanceof Shape ? points : new Shape(points.map(([px, py]) => new Vector2(px, py)))
        const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 })
        return this.geo(g.translate(x, y, z), color, kind, edge)
    }

    // Lit window: pointed when arch > 0. Faces +z; turn it with ry.
    window(x, y, z, w, h, { arch = 0.45, ry = 0, tint = "#ffffff", frame = PIGMENT.ink, sill = null } = {}) {
        this.at(x, y, z, ry, () => {
            const head = h * (1 - arch * 0.6)
            const outline = (g) => (arch
                ? [[-w / 2 - g, -g], [w / 2 + g, -g], [w / 2 + g, head], [w * 0.3 + g * 0.8, h * 0.9 + g * 0.6], [0, h + g * 1.6], [-w * 0.3 - g * 0.8, h * 0.9 + g * 0.6], [-w / 2 - g, head]]
                : [[-w / 2 - g, -g], [w / 2 + g, -g], [w / 2 + g, h + g], [-w / 2 - g, h + g]])
            this.sheet(outline(Math.min(w, h) * 0.12), 0.012, frame, KIND.metal, w, h)
            this.sheet(outline(0), 0.024, tint, KIND.window, w, h)
            if (sill) this.box(0, -h * 0.1, 0.03, w * 1.35, h * 0.08, 0.08, sill)
        })
        return this
    }

    sheet(points, z, color, kind, w = 1, h = 1) {
        const pos = []
        const uv = []
        for (let i = 1; i < points.length - 1; i++) {
            for (const [px, py] of [points[0], points[i], points[i + 1]]) {
                pos.push(px, py, z)
                uv.push(px / w + 0.5, py / h)
            }
        }
        const g = new BufferGeometry()
        g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
        g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
        g.computeVertexNormals()
        return this.geo(g, color, kind)
    }

    // slender stone pinnacle with a crocketed tip
    pinnacle(x, y, z, w, h, color) {
        this.box(x, y, z, w, h * 0.42, w, color)
        this.box(x, y + h * 0.42, z, w * 1.35, h * 0.05, w * 1.35, color)
        this.cone(x, y + h * 0.47, z, w * 0.62, h * 0.53, color, 0, 4)
        return this
    }

    chimney(x, y, z, h = 0.5, color = PIGMENT.limestoneDark) {
        this.box(x, y, z, 0.2, h, 0.2, color, KIND.stone)
        this.box(x, y + h, z, 0.27, 0.05, 0.27, color)
        this.tube(x - 0.045, y + h + 0.05, z, 0.04, 0.035, 0.12, PIGMENT.russet, 0, 6)
        this.tube(x + 0.05, y + h + 0.05, z, 0.04, 0.035, 0.12, PIGMENT.russet, 0, 6)
        return this
    }

    build() {
        const g = new BufferGeometry()
        g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3))
        g.setAttribute("normal", new BufferAttribute(new Float32Array(this.nor), 3))
        g.setAttribute("tint", new BufferAttribute(new Float32Array(this.tint), 3))
        g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uvs), 2))
        g.setAttribute("kind", new BufferAttribute(new Float32Array(this.kinds), 1))
        g.computeBoundingBox()
        g.computeBoundingSphere()
        return g
    }
}

// ---- trees, hedges, hills ----------------------------------------------------

// A lobed crown outline, like foliage in an old engraving
const crown = (r, h, random, lobes = 11) => {
    const pts = []
    for (let i = 0; i < lobes * 3; i++) {
        const t = (i / (lobes * 3)) * Math.PI * 2
        const bump = 1 + 0.13 * Math.abs(Math.sin((t * lobes) / 2)) + (random() - 0.5) * 0.07
        pts.push([Math.cos(t) * r * bump, h / 2 + Math.sin(t) * (h / 2) * bump])
    }
    return pts
}

// Slotted-card tree: two or three crowns crossed on one trunk
export const tree = (paper, x, z, size, color, { bare = 0, layers = 3 } = {}) => {
    const r = paper.random
    paper.at(x, 0, z, r() * 3, () => {
        const trunk = size * 0.42
        paper.tube(0, 0, 0, size * 0.05, size * 0.025, trunk + size * 0.3, PIGMENT.timber, KIND.plank, 6)
        for (let i = 0; i < 3; i++) {
            const t = (i / 3) * Math.PI * 2 + r()
            paper.at(0, trunk * 0.85, 0, [0, t, -0.6 - r() * 0.4], () => paper.tube(0, 0, 0, size * 0.018, size * 0.008, size * 0.4, PIGMENT.timber, 0, 4))
        }
        if (bare > 0.9) return
        for (let i = 0; i < layers; i++) {
            const s = 1 - i * 0.12
            paper.at(0, 0, 0, (i / layers) * Math.PI + r() * 0.3, () => {
                paper.cut(crown(size * 0.3 * s, size * 0.62 * s, r), 0.025, shadeOf(color, 0.86 + r() * 0.26), KIND.foliage, shadeOf(color, 1.35), 0, trunk + size * 0.02 * i, -0.012)
            })
        }
    })
}

export const pine = (paper, x, z, size, color = PIGMENT.pine) => {
    paper.tube(x, 0, z, size * 0.035, size * 0.02, size * 0.3, PIGMENT.timber, 0, 5)
    for (let i = 0; i < 4; i++) {
        const t = i / 4
        paper.cone(x, size * (0.16 + t * 0.58), z, size * 0.23 * (1 - t * 0.7), size * 0.34, shadeOf(color, 0.85 + t * 0.35), KIND.foliage, 7)
    }
}

export const poplar = (paper, x, z, size, color) => {
    const r = paper.random
    paper.tube(x, 0, z, size * 0.03, size * 0.015, size * 0.3, PIGMENT.timber, 0, 5)
    paper.at(x, 0, z, r() * 2, () => {
        for (let i = 0; i < 2; i++) {
            paper.at(0, 0, 0, (i * Math.PI) / 2, () =>
                paper.cut(crown(size * 0.115, size * 0.84, r, 14), 0.025, shadeOf(color, 0.9 + i * 0.16), KIND.foliage, shadeOf(color, 1.3), 0, size * 0.15, -0.012))
        }
    })
}

export const bush = (paper, x, z, size, color) => {
    const r = paper.random
    paper.at(x, 0, z, r() * 3, () => {
        for (let i = 0; i < 2; i++) {
            paper.at(0, 0, 0, i * 1.5, () => paper.cut(crown(size * 0.55, size * 0.8, r, 7), 0.02, shadeOf(color, 0.85 + r() * 0.3), KIND.foliage, shadeOf(color, 1.3), 0, -size * 0.12, 0))
        }
    })
}

export const autumn = (random) => AUTUMN[Math.floor(random() * AUTUMN.length)]

export const shadeOf = (color, k) => {
    const s = new Color(color)
    return new Color(Math.min(1, s.r * k), Math.min(1, s.g * k), Math.min(1, s.b * k))
}

// A long hill cut from one sheet, optionally fringed with trees
export const ridge = (paper, z, width, height, color, { trees = 0, kind = KIND.foliage, base = 0, seed = 1, pines = false, depth = 0.05, x = 0 } = {}) => {
    const r = seeded(seed)
    const phase = r() * 9
    const level = (t) => height * (0.55 + 0.25 * Math.sin(t * 5 + phase) + 0.2 * Math.sin(t * 11 + phase * 2)) * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, t))), 0.35)
    const top = []
    const steps = 60
    for (let i = 0; i <= steps; i++) top.push([(i / steps - 0.5) * width, base + Math.max(0.02, level(i / steps))])
    paper.cut([[width / 2, base], ...top.slice().reverse(), [-width / 2, base]], depth, color, kind, PIGMENT.cream, x, 0, z)
    for (let i = 0; i < trees; i++) {
        const t = 0.03 + r() * 0.94
        const s = 0.35 + r() * 0.55
        const px = (t - 0.5) * width + x
        const py = base + level(t) - 0.06
        const outline = pines || r() < 0.25
            ? [[-0.16 * s, 0], [0.16 * s, 0], [0.06 * s, s * 0.6], [0.1 * s, s * 0.6], [0, s * 1.35], [-0.1 * s, s * 0.6], [-0.06 * s, s * 0.6]]
            : crown(0.32 * s, 0.85 * s, r, 7)
        paper.cut(outline, 0.03, shadeOf(pines ? color : autumn(r), 0.8 + r() * 0.3), KIND.foliage, PIGMENT.cream, px, py, z - 0.04)
    }
}

// Flat ribbon along points [x, z, halfWidth], for rivers and lanes
export const ribbon = (path, y, samples = 90) => {
    const pts = samplePath(path, samples)
    const pos = []
    const uv = []
    const idx = []
    let along = 0
    pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)]
        const o = pts[Math.max(i - 1, 0)]
        const dx = q[0] - o[0]
        const dz = q[1] - o[1]
        const l = Math.hypot(dx, dz) || 1
        if (i) along += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1])
        for (const s of [-1, 1]) {
            pos.push(p[0] + (-dz / l) * p[2] * s, y, p[1] + (dx / l) * p[2] * s)
            uv.push(s * 0.5 + 0.5, along)
        }
        if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2)
    })
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
}

// Catmull-Rom through [x, z, ...rest]; every component is interpolated
export const samplePath = (path, samples, closed = false) => {
    const out = []
    const last = path.length - 1
    const pick = (i) => (closed ? path[(i + path.length) % path.length] : path[Math.min(last, Math.max(0, i))])
    const spans = closed ? path.length : last
    for (let s = 0; s <= samples; s++) {
        const f = (s / samples) * spans
        const i = Math.min(spans - 1, Math.floor(f))
        const t = f - i
        const [p0, p1, p2, p3] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)]
        out.push(p1.map((_, k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)))
    }
    return out
}

// Position and heading at t (0..1) on an evenly walked path
export const walker = (path, closed = true, samples = 240) => {
    const pts = samplePath(path, samples, closed)
    const lengths = [0]
    for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
    const total = lengths[lengths.length - 1]
    const place = (d, out) => {
        let i = 1
        while (i < lengths.length - 1 && lengths[i] < d) i++
        const span = lengths[i] - lengths[i - 1] || 1
        const f = (d - lengths[i - 1]) / span
        out.x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f
        out.z = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f
        return out
    }
    const ahead = { x: 0, z: 0 }
    return (t, out) => {
        const d = (closed ? ((t % 1) + 1) % 1 : Math.min(1, Math.max(0, t))) * total
        place(d, out)
        place(closed ? (d + 0.15) % total : Math.min(total, d + 0.15), ahead)
        const dx = ahead.x - out.x
        const dz = ahead.z - out.z
        if (dx || dz) out.heading = Math.atan2(-dz, dx)
        return out
    }
}
