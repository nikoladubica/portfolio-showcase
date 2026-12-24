// The binding: grained hide over thick boards, gold leaf pressed into it, aged brass.
// Everything else in the book is matt paper; this is the one surface that takes a shine.
import {
    BufferAttribute, BufferGeometry, DataTexture, DoubleSide, ExtrudeGeometry, LinearFilter,
    LinearMipmapLinearFilter, Matrix4, RepeatWrapping, RGBAFormat, ShaderMaterial, Shape, SphereGeometry,
    Vector2, Vector3,
} from "three"
import { Paper } from "./kit"
import { PIGMENT } from "./palette"
import { leatherFragment, leatherVertex } from "./shaders"
import { seeded } from "./random"

// Red: the pebbled grain. Green: pores. Blue: long creases. Tiles in both directions.
const grainTexture = (size) => {
    const data = new Uint8Array(size * size * 4)
    const cells = (count, seed) => {
        const random = seeded(seed)
        const px = Float32Array.from({ length: count * count }, random)
        const py = Float32Array.from({ length: count * count }, random)
        // distance between the two nearest cell centres: 0 in the valley between pebbles
        return (u, v) => {
            const x = u * count
            const y = v * count
            const cx = Math.floor(x)
            const cy = Math.floor(y)
            let near = 9
            let next = 9
            for (let j = cy - 1; j <= cy + 1; j++) {
                for (let i = cx - 1; i <= cx + 1; i++) {
                    const k = ((j + count) % count) * count + ((i + count) % count)
                    const dx = i + px[k] - x
                    const dy = j + py[k] - y
                    const d = dx * dx + dy * dy
                    if (d < near) { next = near; near = d } else if (d < next) next = d
                }
            }
            return Math.sqrt(next) - Math.sqrt(near)
        }
    }
    const coarse = cells(26, 5)
    const small = cells(47, 11)
    const crease = cells(7, 23)
    const random = seeded(31)
    const round = (d, w) => {
        const t = Math.min(1, d / w)
        return t * (2 - t)
    }
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const u = x / size
            const v = y / size
            const i = (y * size + x) * 4
            const fine = small(u, v)
            data[i] = 255 * (round(coarse(u, v), 0.5) * 0.62 + round(fine, 0.5) * 0.38)
            data[i + 1] = 255 * Math.min(1, 0.35 + random() * 0.5 + fine * 0.3)
            data[i + 2] = 255 * round(crease(u, v), 0.09)
            data[i + 3] = 255
        }
    }
    const t = new DataTexture(data, size, size, RGBAFormat)
    t.wrapS = t.wrapT = RepeatWrapping
    t.magFilter = LinearFilter
    t.minFilter = LinearMipmapLinearFilter
    t.generateMipmaps = true
    t.anisotropy = 8
    t.needsUpdate = true
    return t
}

// Leather nobody has tooled: no gold, nothing pressed, neither rubbed nor grimy.
const untooled = () => {
    const t = new DataTexture(new Uint8Array([0, 0, 128, 255]), 1, 1, RGBAFormat)
    t.needsUpdate = true
    return t
}

export const createLeather = (air, small) => {
    const grain = { value: grainTexture(small ? 256 : 512) }
    const blank = untooled()
    const materials = []
    const material = (defines, art, w, h) => {
        const m = new ShaderMaterial({
            vertexShader: leatherVertex,
            fragmentShader: leatherFragment,
            side: DoubleSide,
            defines,
            uniforms: {
                ...air,
                uGrain: grain,
                uArt: { value: art },
                uArtSize: { value: new Vector2(w, h) },
                uTexel: { value: art.image.width },
            },
        })
        materials.push(m)
        return m
    }
    return {
        // `art` is a tooling map (see coverTexture) that covers w by h world units
        hide: (art = blank, w = 1, h = 1) => material({}, art, w, h),
        brass: () => material({ BRASS: 1 }, blank, 1, 1),
        dispose() {
            grain.value.dispose()
            blank.dispose()
            materials.forEach((m) => m.dispose())
        },
    }
}

// ---- shapes ----------------------------------------------------------------------

const surface = (pos, nor, uv, skin, rub, idx) => {
    const g = new BufferGeometry()
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3))
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
    g.setAttribute("skin", new BufferAttribute(new Float32Array(skin), 2))
    g.setAttribute("rub", new BufferAttribute(new Float32Array(rub), 1))
    g.setIndex(idx)
    return g
}

// A board with leather drawn over it: softly padded, turned in round the edges. It runs
// from the spine at x = 0 out to side * w, its outer face looking down from y.
export const boardGeometry = (side, w, d, y, thick) => {
    const roll = 0.1
    const corner = 0.2
    const rings = [
        // inset, height above the outer face, normal outwards, normal up, how rubbed
        [2.2, -0.07, 0, -1, 0], [1.1, -0.055, 0.04, -1, 0], [0.45, -0.025, 0.08, -1, 0.05], [roll, 0, 0.12, -1, 0.35],
    ]
    for (let i = 1; i <= 5; i++) {
        const a = (i / 5) * (Math.PI / 2)
        rings.push([roll * (1 - Math.sin(a)), roll * (1 - Math.cos(a)), Math.sin(a), -Math.cos(a), 1 - 0.3 * (i / 5)])
    }
    rings.push([0, thick, 1, 0, 0.5], [0.3, thick, 0, 1, 0.1])

    const outline = []
    for (const [cx, cz, from] of [[w, d / 2, 0], [0, d / 2, 1], [0, -d / 2, 2], [w, -d / 2, 3]]) {
        for (let i = 0; i <= 5; i++) {
            const a = (from + i / 5) * (Math.PI / 2)
            outline.push([cx, cz, Math.cos(a), Math.sin(a)])
        }
    }
    const pos = []
    const nor = []
    const uv = []
    const skin = []
    const rub = []
    const idx = []
    const add = (x, h, z, nx, ny, nz, sx, sz, r) => {
        pos.push(side * x, y + h, z)
        nor.push(side * nx, ny, nz)
        uv.push(x / w, 0.5 - z / d)
        skin.push(sx, -sz)
        rub.push(r)
    }
    let run = 0
    rings.forEach(([inset, h, out, up, r], k) => {
        if (k > 3) run += Math.hypot(inset - rings[k - 1][0], h - rings[k - 1][1])
        const flat = k > 3 ? roll : inset
        const len = Math.hypot(out, up)
        for (const [cx, cz, nx, nz] of outline) {
            const ax = cx - Math.sign(cx - w / 2) * corner
            const az = cz - Math.sign(cz) * corner
            // deep insets shrink towards the middle instead of folding the corner over
            const at = (o) => (o <= corner
                ? [ax + nx * (corner - o), az + nz * (corner - o)]
                : [ax - Math.sign(cx - w / 2) * (o - corner), az - Math.sign(cz) * (o - corner)])
            const [x, z] = at(inset)
            const [sx, sz] = at(flat)
            add(x, h, z, (nx * out) / len, up / len, (nz * out) / len, sx + nx * run, sz + nz * run, r)
        }
    })
    const n = outline.length
    for (let k = 0; k < rings.length - 1; k++) {
        for (let i = 0; i < n; i++) {
            const a = k * n + i
            const b = k * n + ((i + 1) % n)
            idx.push(a, b, a + n, b, b + n, a + n)
        }
    }
    const middle = pos.length / 3
    add(w / 2, rings[0][1], 0, 0, -1, 0, w / 2, 0, 0)
    for (let i = 0; i < n; i++) idx.push(middle, (i + 1) % n, i)
    return surface(pos, nor, uv, skin, rub, idx)
}

export const SPINE_BANDS = [-4.7, -2.35, 0, 2.35, 4.7]

// The spine is drawn from the hinge of one board to the hinge of the other, over raised
// cords. It is bent again whenever the boards move.
export const createSpine = (radius, d) => {
    const across = 22
    const along = 120
    const pos = new Array((across + 1) * (along + 1) * 3).fill(0)
    const uv = []
    const skin = []
    const rub = []
    const idx = []
    const lift = []
    for (let j = 0; j <= along; j++) {
        const z = (j / along - 0.5) * d
        const cord = SPINE_BANDS.reduce((s, b) => s + Math.exp(-(((z - b) / 0.2) ** 4)), 0)
        const cap = Math.max(0, (Math.abs(z) - d / 2 + 0.16) / 0.16)
        lift.push(cord * 0.15 - cap * cap * 0.16)
        for (let i = 0; i <= across; i++) {
            const s = i / across
            uv.push(s, 1 - j / along)
            skin.push(s * radius * 2.4, -z)
            rub.push(Math.min(1, cord * 0.5 + (cap > 0 ? 0.9 : 0)) * Math.sin(Math.PI * s))
            if (i && j) {
                const a = j * (across + 1) + i
                idx.push(a, a - 1, a - across - 1, a - 1, a - across - 2, a - across - 1)
            }
        }
    }
    const geometry = surface(pos, pos, uv, skin, rub, idx)
    const p = geometry.attributes.position
    return {
        geometry,
        // 0 shut: half a round, flattened. 1 open: folded away under the gutter.
        bend(t) {
            const sweep = Math.PI * (1 - t)
            const flat = (1 - t) ** 2 * 0.52
            for (let i = 0; i <= across; i++) {
                const s = i / across
                const a = sweep * s
                const full = Math.sin(Math.PI * s)
                for (let j = 0; j <= along; j++) {
                    const r = radius + lift[j] * Math.sqrt(full)
                    p.setXYZ(j * (across + 1) + i, -Math.sin(a) * r + radius * flat * full, -Math.cos(a) * r, (j / along - 0.5) * d)
                }
            }
            p.needsUpdate = true
            geometry.computeVertexNormals()
        },
    }
}

// ---- brass -------------------------------------------------------------------------

const curved = (start, curves) => {
    const s = new Shape()
    s.moveTo(...start)
    for (const c of curves) {
        if (c.length === 2) s.lineTo(...c)
        else s.quadraticCurveTo(...c)
    }
    s.closePath()
    return s
}

// A cast plate laid on the outer face of a board: shape x runs along (ix, 0, 0), shape y
// along (0, 0, iz), and it stands proud downwards from y.
const plate = (p, shape, x, y, z, ix, iz, depth = 0.05) => {
    const bevel = 0.035
    const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 10 })
    g.applyMatrix4(new Matrix4().makeBasis(new Vector3(ix, 0, 0), new Vector3(0, 0, iz), new Vector3(0, -1, 0)).setPosition(x, y, z))
    p.geo(g, PIGMENT.brass)
}

const stud = (p, x, y, z, r) => p.geo(new SphereGeometry(r, 20, 12).scale(1, 0.62, 1).translate(x, y, z), PIGMENT.brass)

export const cornerGeometry = (side, w, d, y) => {
    const p = new Paper(3)
    const trefoil = curved([-0.05, -0.05], [[1.75, -0.05], [1.62, 0.44, 1.1, 0.46], [1.3, 1.3, 0.46, 1.1], [0.44, 1.62, -0.05, 1.75]])
    for (const outer of [false, true]) {
        for (const s of [-1, 1]) {
            const x = side * (outer ? w : 0.05)
            const inX = outer ? -side : side
            plate(p, trefoil, x, y, (s * d) / 2, inX, -s)
            stud(p, x + inX * 0.52, y - 0.07, s * (d / 2 - 0.52), 0.21)
            for (const [a, b] of [[1.36, 0.17], [0.17, 1.36]]) stud(p, x + inX * a, y - 0.07, s * (d / 2 - b), 0.065)
        }
    }
    return p.build()
}

// Two clasps: a plate on the cover, a hinge at its edge and a strap down the fore-edge.
export const claspGeometry = (side, w, y) => {
    const p = new Paper(8)
    const tongue = curved([-0.02, -0.44], [[0.95, -0.44], [1.05, -0.3, 1.25, -0.26], [1.45, -0.2, 1.72, 0], [1.45, 0.2, 1.25, 0.26], [1.05, 0.3, 0.95, 0.44], [-0.02, 0.44]])
    for (const z of [-3.4, 3.4]) {
        plate(p, tongue, side * w, y, z, -side, 1)
        for (const [a, b] of [[0.3, -0.24], [0.3, 0.24], [1.22, 0]]) stud(p, side * (w - a), y - 0.07, z + b, 0.085)
        p.at(side * (w + 0.05), y + 0.02, z - 0.46, [Math.PI / 2, 0, 0], () => p.tube(0, 0, 0, 0.12, 0.12, 0.92, PIGMENT.brass, 0, 14))
        p.box(side * (w + 0.08), y, z, 0.08, -y * 2 - 0.34, 0.7, PIGMENT.brass)
        p.at(side * (w + 0.05), -y - 0.3, z - 0.4, [Math.PI / 2, 0, 0], () => p.tube(0, 0, 0, 0.1, 0.1, 0.8, PIGMENT.brass, 0, 14))
    }
    return p.build()
}
