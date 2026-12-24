// The binding: grained hide over thick boards, with gold leaf pressed into it.
// Everything else in the book is matt paper; this is the one surface that takes a shine.
import {
    BufferAttribute, BufferGeometry, Color, DataTexture, DoubleSide, LinearFilter, LinearMipmapLinearFilter,
    RepeatWrapping, RGBAFormat, ShaderMaterial, Vector2,
} from "three"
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

const single = (r, g, b) => {
    const t = new DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, RGBAFormat)
    t.needsUpdate = true
    return t
}

export const createLeather = (air, small) => {
    const grain = { value: grainTexture(small ? 256 : 512) }
    const green = new Color(PIGMENT.bottleGreen)
    const untooled = single(0, 0, 0)
    const plain = single(green.r * 255, green.g * 255, green.b * 255)
    const materials = []
    return {
        // `art` is what paintCover returns, stretched over w by h world units
        hide({ tooling, dye } = { tooling: untooled, dye: plain }, w = 1, h = 1) {
            const m = new ShaderMaterial({
                vertexShader: leatherVertex,
                fragmentShader: leatherFragment,
                side: DoubleSide,
                uniforms: {
                    ...air,
                    uGrain: grain,
                    uArt: { value: tooling },
                    uDye: { value: dye },
                    uArtSize: { value: new Vector2(w, h) },
                    uTexel: { value: tooling.image.width },
                },
            })
            materials.push(m)
            return m
        },
        dispose() {
            for (const t of [grain.value, untooled, plain, ...materials]) t.dispose()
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

// The spine is drawn from the hinge of one board to the hinge of the other. It is
// bent again whenever the boards move.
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
        const cap = Math.max(0, (Math.abs(z) - d / 2 + 0.16) / 0.16)
        lift.push(-cap * cap * 0.16)
        for (let i = 0; i <= across; i++) {
            const s = i / across
            uv.push(s, 1 - j / along)
            skin.push(s * radius * 2.4, -z)
            rub.push((cap > 0 ? 0.9 : 0) * Math.sin(Math.PI * s))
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
