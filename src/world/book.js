import { BufferAttribute, BufferGeometry, Group, Mesh } from "three"
import { KIND, Paper } from "./kit"
import { paperMaterial } from "./materials"
import { boardGeometry, claspGeometry, cornerGeometry, createLeather, createSpine, SPINE_BANDS } from "./leather"
import { coverTexture, HALF_D, HALF_W, spineTexture } from "./textures"

const THICK = 1.5
const GAP = 0.08
const COLS = 26
const ROWS = 2
// the boards stand a little proud of the pages all round
const BOARD_W = HALF_W + 0.36
const BOARD_D = HALF_D * 2 + 0.6
const BOARD = 0.24
const OUTER = -THICK - BOARD

// A sheet lying in x,z with u running left to right and v front to back.
const sheet = (x0, x1, u0, u1, y, cols = 1) => {
    const pos = []
    const uv = []
    const idx = []
    for (let j = 0; j <= ROWS; j++) {
        for (let i = 0; i <= cols; i++) {
            const t = i / cols
            pos.push(x0 + (x1 - x0) * t, y, -HALF_D + (j / ROWS) * HALF_D * 2)
            uv.push(u0 + (u1 - u0) * t, 1 - j / ROWS)
        }
    }
    for (let j = 0; j < ROWS; j++) {
        for (let i = 0; i < cols; i++) {
            const a = j * (cols + 1) + i
            const b = a + cols + 1
            idx.push(a, b, a + 1, b, b + 1, a + 1)
        }
    }
    const g = new BufferGeometry()
    const n = pos.length / 3
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3))
    g.setAttribute("normal", new BufferAttribute(new Float32Array(Array.from({ length: n }, () => [0, 1, 0]).flat()), 3))
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2))
    g.setAttribute("tint", new BufferAttribute(new Float32Array(n * 3).fill(1), 3))
    g.setAttribute("kind", new BufferAttribute(new Float32Array(n).fill(KIND.print), 1))
    g.setIndex(idx)
    return g
}

// Half of the pages, one side of the gutter. side = -1 left, 1 right.
const half = (side) => {
    const p = new Paper(side + 5)
    const mid = side * (HALF_W / 2 + GAP / 2)
    const w = HALF_W - GAP
    // built in gatherings so the fore-edge reads as many sheets
    for (let i = 0; i < 9; i++) {
        const step = (i % 2) * 0.03
        p.box(mid - (side * step) / 2, -THICK + (i * THICK) / 9, 0, w - step, THICK / 9 - 0.006, HALF_D * 2 - step * 2, i % 3 ? "#e6d5ae" : "#d4bf90", KIND.metal)
    }
    // the lining behind the gutter
    p.box(side * 0.03, -THICK - 0.2, 0, 0.06, THICK + 0.2, HALF_D * 2 + 0.3, "#4a1a14", KIND.metal)
    return p
}

export const createBook = (air, small = false) => {
    const root = new Group()
    const materials = []
    const printed = (map) => {
        const m = paperMaterial(air, { map })
        materials.push(m)
        return m
    }
    const plain = printed(null)

    const right = new Group()
    right.add(new Mesh(half(1).build(), plain))
    const left = new Group()
    left.add(new Mesh(half(-1).build(), plain))
    root.add(right, left)

    // the binding: two leather boards, the spine between them, brass on the front
    const leather = createLeather(air, small)
    const coverMap = coverTexture(small)
    const spineMap = spineTexture(SPINE_BANDS, BOARD_D - 0.1)
    const brass = leather.brass()
    right.add(new Mesh(boardGeometry(1, BOARD_W, BOARD_D, OUTER, BOARD), leather.hide()))
    left.add(new Mesh(boardGeometry(-1, BOARD_W, BOARD_D, OUTER, BOARD), leather.hide(coverMap, BOARD_W, BOARD_D)))
    left.add(new Mesh(cornerGeometry(-1, BOARD_W, BOARD_D, OUTER), brass))
    // clasps reach round the fore-edge while the book is shut
    const claspMesh = new Mesh(claspGeometry(-1, BOARD_W, OUTER), brass)
    left.add(claspMesh)
    const spine = createSpine(-OUTER, BOARD_D - 0.1)
    const spineMesh = new Mesh(spine.geometry, leather.hide(spineMap, -OUTER * 2.4, BOARD_D - 0.1))
    spineMesh.frustumCulled = false
    root.add(spineMesh)

    const pageL = new Mesh(sheet(-HALF_W, 0, 0, 0.5, 0.012), printed(null))
    const pageR = new Mesh(sheet(0, HALF_W, 0.5, 1, 0.012), printed(null))
    left.add(pageL)
    right.add(pageR)

    // Three loose leaves: the printed one, and two that follow it on longer journeys.
    const leaf = () => {
        const front = new Mesh(sheet(0, HALF_W, 0.5, 1, 0, COLS), printed(null))
        const back = new Mesh(sheet(0, HALF_W, 0.5, 0, 0, COLS), printed(null))
        const g = new Group()
        g.add(front, back)
        g.visible = false
        root.add(g)
        return { g, front, back }
    }
    const loose = [leaf(), leaf(), leaf()]

    // Bend one leaf: t = 0 lies on the right, 1 on the left. The free edge lags the
    // spine, so the paper curls over instead of swinging like a door.
    const bend = ({ front, back }, t) => {
        const swing = t * Math.PI
        const curl = Math.sin(swing) * 1.15
        let x = 0
        let y = 0.03
        const step = HALF_W / COLS
        const pf = front.geometry.attributes.position
        const pb = back.geometry.attributes.position
        const nf = front.geometry.attributes.normal
        const nb = back.geometry.attributes.normal
        for (let i = 0; i <= COLS; i++) {
            const s = i / COLS
            const angle = Math.max(0.0015, Math.min(Math.PI - 0.0015, swing + curl * (0.55 - s * 1.25)))
            if (i) {
                x += Math.cos(angle) * step
                y += Math.sin(angle) * step
            }
            const nx = -Math.sin(angle)
            const ny = Math.cos(angle)
            const lift = 0.02
            for (let j = 0; j <= ROWS; j++) {
                const k = j * (COLS + 1) + i
                pf.setXYZ(k, x + nx * lift, Math.max(0.03, y + ny * lift), pf.getZ(k))
                pb.setXYZ(k, x - nx * lift, Math.max(0.03, y - ny * lift), pb.getZ(k))
                nf.setXYZ(k, nx, ny, 0)
                nb.setXYZ(k, -nx, -ny, 0)
            }
        }
        for (const a of [pf, pb, nf, nb]) a.needsUpdate = true
    }

    const setMap = (mesh, map) => { mesh.material.uniforms.uMap.value = map }
    const maps = [null, null]

    return {
        root,
        // 0 shut, 1 lying open
        open(t) {
            left.rotation.z = -Math.PI * (1 - t)
            pageL.visible = t > 0.001
            claspMesh.visible = t < 0.02
            spineMesh.visible = t < 0.999
            if (spineMesh.visible) spine.bend(t)
        },
        show(map) {
            maps[0] = maps[1] = map
            setMap(pageL, map)
            setMap(pageR, map)
            for (const l of loose) l.g.visible = false
        },
        // Prepare to turn from one spread to another; dir 1 turns forwards.
        prepare(from, to, dir) {
            maps[0] = dir > 0 ? from : to
            maps[1] = dir > 0 ? to : from
            setMap(pageL, maps[0])
            setMap(pageR, maps[1])
            for (const l of loose) {
                setMap(l.front, maps[0])
                setMap(l.back, maps[1])
            }
        },
        turn(t, dir, sheets) {
            loose.forEach((l, i) => {
                const local = Math.min(1, Math.max(0, t * (1 + (sheets - 1) * 0.22) - i * 0.22))
                l.g.visible = i < sheets && local > 0 && local < 1
                if (!l.g.visible) {
                    // a leaf that has landed must stay down until the turn is over
                    if (i < sheets && local >= 1) l.g.visible = true
                    else return
                }
                const eased = local * local * (3 - 2 * local)
                bend(l, dir > 0 ? eased : 1 - eased)
                l.g.position.y = i * 0.004
            })
        },
        dispose() {
            coverMap.dispose()
            spineMap.dispose()
            leather.dispose()
            materials.forEach((m) => m.dispose())
            root.traverse((o) => o.geometry?.dispose())
        },
    }
}
