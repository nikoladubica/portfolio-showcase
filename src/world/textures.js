import { CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat } from "three"
import { seeded } from "./random"

export const HALF_W = 10
export const HALF_D = 6.5

const DISPLAY = "'Cormorant Garamond', Georgia, serif"
const BLACK = "'UnifrakturCook', 'Cormorant Garamond', Georgia, serif"
const INK = "#3a2c1d"

// Four independent channels of soft, tiling noise. Nearly everything watery, foggy or
// hand-made in the book samples this one small texture.
let shared = null
export const noiseTexture = () => {
    if (shared) return shared
    const size = 256
    const data = new Uint8Array(size * size * 4)
    for (let channel = 0; channel < 4; channel++) {
        const random = seeded(77 + channel * 13)
        const sum = new Float32Array(size * size)
        let weight = 1
        let total = 0
        for (const cells of [4, 8, 16, 32, 64]) {
            const grid = Float32Array.from({ length: cells * cells }, random)
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    const fx = (x / size) * cells
                    const fy = (y / size) * cells
                    const x0 = Math.floor(fx)
                    const y0 = Math.floor(fy)
                    const sx = (fx - x0) ** 2 * (3 - 2 * (fx - x0))
                    const sy = (fy - y0) ** 2 * (3 - 2 * (fy - y0))
                    const at = (i, j) => grid[(j % cells) * cells + (i % cells)]
                    const top = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * sx
                    const low = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * sx
                    sum[y * size + x] += (top + (low - top) * sy) * weight
                }
            }
            total += weight
            weight *= 0.55
        }
        for (let i = 0; i < sum.length; i++) {
            const v = sum[i] / total
            data[i * 4 + channel] = Math.max(0, Math.min(255, ((v - 0.5) * 1.5 + 0.5) * 255))
        }
    }
    shared = new DataTexture(data, size, size, RGBAFormat)
    shared.wrapS = shared.wrapT = RepeatWrapping
    shared.magFilter = LinearFilter
    shared.minFilter = LinearMipmapLinearFilter
    shared.generateMipmaps = true
    shared.needsUpdate = true
    return shared
}

const canvas = (w, h) => {
    const el = document.createElement("canvas")
    el.width = w
    el.height = h
    return el
}

const finish = (el) => {
    const t = new CanvasTexture(el)
    t.anisotropy = 8
    return t
}

// Text on canvas needs its webfont in memory first, or it is drawn in the fallback.
export const loadLettering = () => Promise.all([
    document.fonts.load(`600 80px ${DISPLAY}`, "Nikola Čučuković"),
    document.fonts.load(`italic 400 80px ${DISPLAY}`, "Čć"),
    document.fonts.load(`700 80px ${BLACK}`, "Village"),
]).catch(() => null)

const spaced = (ctx, text, x, y, gap) => {
    const widths = [...text].map((ch) => ctx.measureText(ch).width + gap)
    let at = x - (widths.reduce((s, w) => s + w, 0) - gap) / 2
    const align = ctx.textAlign
    ctx.textAlign = "left"
    ;[...text].forEach((ch, i) => {
        ctx.fillText(ch, at, y)
        at += widths[i]
    })
    ctx.textAlign = align
}

const paperGround = (ctx, w, h, seed) => {
    const random = seeded(seed)
    ctx.fillStyle = "#ecdfc0"
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 90; i++) {
        const r = (0.03 + random() * 0.16) * h
        const x = random() * w
        const y = random() * h
        const g = ctx.createRadialGradient(x, y, 0, x, y, r)
        g.addColorStop(0, random() < 0.5 ? "rgba(150,110,56,0.07)" : "rgba(255,248,226,0.13)")
        g.addColorStop(1, "rgba(150,110,56,0)")
        ctx.fillStyle = g
        ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 240; i++) {
        ctx.fillStyle = `rgba(112,72,30,${0.05 + random() * 0.16})`
        ctx.beginPath()
        ctx.arc(random() * w, random() * h, random() * 2.4, 0, 7)
        ctx.fill()
    }
}

// A corner of penwork: three tendrils, a few leaves
const flourish = (ctx, x, y, sx, sy) => {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(sx, sy)
    ctx.lineWidth = 0.03
    ctx.strokeStyle = INK
    ctx.fillStyle = "#8c3227"
    for (const [ex, ey, bend] of [[1.5, 0.12, 0.5], [0.12, 1.5, -0.5], [0.85, 0.85, 0]]) {
        ctx.beginPath()
        ctx.moveTo(0.1, 0.1)
        ctx.quadraticCurveTo(ex * 0.5 + bend * 0.3, ey * 0.5 - bend * 0.3, ex, ey)
        ctx.arc(ex - 0.07, ey, 0.07, 0, 4.4)
        ctx.stroke()
    }
    for (const [lx, ly, t] of [[0.55, 0.32, 0.3], [0.32, 0.55, 1.2], [1.0, 0.14, 0], [0.14, 1.0, 1.57]]) {
        ctx.beginPath()
        ctx.ellipse(lx, ly, 0.13, 0.05, t, 0, 7)
        ctx.fill()
    }
    ctx.restore()
}

// One double page. `paint(ctx)` draws the chapter's ground in world units: x runs
// -10..10 across the spread, y is world z, -6.5 (top) to 6.5 (bottom).
export const spreadTexture = ({ title, motto, folio, paint }, width = 2048) => {
    const height = Math.round((width * HALF_D) / HALF_W)
    const el = canvas(width, height)
    const ctx = el.getContext("2d")
    paperGround(ctx, width, height, folio * 31 + 4)
    const k = width / (HALF_W * 2)

    ctx.save()
    ctx.setTransform(k, 0, 0, k, width / 2, height / 2)
    // washes stay inside the frame, with a ragged painted edge
    ctx.save()
    ctx.beginPath()
    ctx.rect(-9.35, -5.9, 18.7, 10.9)
    ctx.clip()
    paint?.(ctx)
    ctx.restore()

    ctx.strokeStyle = INK
    ctx.lineWidth = 0.05
    ctx.strokeRect(-9.5, -6.05, 19, 11.2)
    ctx.lineWidth = 0.018
    ctx.strokeRect(-9.36, -5.91, 18.72, 10.92)
    for (const [x, y, sx, sy] of [[-9.36, -5.91, 1, 1], [9.36, -5.91, -1, 1], [-9.36, 5.01, 1, -1], [9.36, 5.01, -1, -1]]) flourish(ctx, x, y, sx, sy)

    ctx.fillStyle = INK
    ctx.textAlign = "center"
    ctx.textBaseline = "alphabetic"
    ctx.font = `700 0.66px ${BLACK}`
    ctx.fillText(title, -4.9, 5.92)
    ctx.font = `italic 400 0.5px ${DISPLAY}`
    ctx.fillText(motto, 4.9, 5.88)
    ctx.restore()

    // the page falls away into the gutter
    const gutter = ctx.createLinearGradient(width / 2 - k * 1.3, 0, width / 2 + k * 1.3, 0)
    gutter.addColorStop(0, "rgba(60,38,16,0)")
    gutter.addColorStop(0.42, "rgba(60,38,16,0.24)")
    gutter.addColorStop(0.5, "rgba(38,22,8,0.72)")
    gutter.addColorStop(0.58, "rgba(60,38,16,0.24)")
    gutter.addColorStop(1, "rgba(60,38,16,0)")
    ctx.fillStyle = gutter
    ctx.fillRect(width / 2 - k * 1.3, 0, k * 2.6, height)
    const edge = ctx.createLinearGradient(0, 0, 0, height)
    edge.addColorStop(0, "rgba(96,62,26,0.35)")
    edge.addColorStop(0.06, "rgba(96,62,26,0)")
    edge.addColorStop(0.94, "rgba(96,62,26,0)")
    edge.addColorStop(1, "rgba(96,62,26,0.3)")
    ctx.fillStyle = edge
    ctx.fillRect(0, 0, width, height)
    return finish(el)
}

// Tooling for the leather, not a picture of it: red is gold leaf, green is pressed blind,
// blue is wear (dark grime, mid untouched, bright rubbed). The shader makes the hide.
const tooling = (w, h, scale, { gilt, blind, wear }) => {
    const layer = (ground, paint, only) => {
        const el = canvas(w * scale, h * scale)
        const ctx = el.getContext("2d")
        ctx.fillStyle = ground
        ctx.fillRect(0, 0, el.width, el.height)
        ctx.save()
        ctx.scale(scale, scale)
        ctx.strokeStyle = ctx.fillStyle = "#fff"
        paint?.(ctx)
        ctx.restore()
        ctx.globalCompositeOperation = "multiply"
        ctx.fillStyle = only
        ctx.fillRect(0, 0, el.width, el.height)
        return el
    }
    const el = layer("#000", gilt, "#f00")
    const ctx = el.getContext("2d")
    ctx.globalCompositeOperation = "lighter"
    ctx.drawImage(layer("#000", blind, "#0f0"), 0, 0)
    ctx.drawImage(layer("#808080", wear, "#00f"), 0, 0)
    return finish(el)
}

const lozenge = (ctx, x, y, s) => {
    ctx.beginPath()
    ctx.moveTo(x, y - s)
    ctx.lineTo(x + s, y)
    ctx.lineTo(x, y + s)
    ctx.lineTo(x - s, y)
    ctx.closePath()
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(x, y, s * 0.25, 0, 7)
    ctx.fill()
}

// The front board, 1024 by 1331, spine at the left.
export const coverTexture = (small) => {
    const w = 1024
    const h = 1331
    const cx = w / 2
    const arch = (ctx) => {
        ctx.beginPath()
        ctx.moveTo(cx - 210, 905)
        ctx.lineTo(cx - 210, 690)
        ctx.quadraticCurveTo(cx - 200, 520, cx, 430)
        ctx.quadraticCurveTo(cx + 200, 520, cx + 210, 690)
        ctx.lineTo(cx + 210, 905)
        ctx.closePath()
    }
    const frame = (ctx, inset, lw) => {
        ctx.lineWidth = lw
        ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
    }
    const gilt = (ctx) => {
        frame(ctx, 46, 7)
        frame(ctx, 62, 2.5)
        frame(ctx, 118, 2.5)
        frame(ctx, 128, 4)
        // rolled border of lozenges between the frames
        ctx.lineWidth = 2.5
        for (let x = 90; x <= w - 88; x += (w - 180) / 18) { lozenge(ctx, x, 90, 17); lozenge(ctx, x, h - 90, 17) }
        for (let y = 90 + 48; y <= h - 110; y += (h - 180) / 24) { lozenge(ctx, 90, y, 17); lozenge(ctx, w - 90, y, 17) }
        // pointed arch, and through it the towers in the fog
        ctx.save()
        arch(ctx)
        ctx.lineWidth = 7
        ctx.stroke()
        ctx.clip()
        const tower = (x, tw, top, cap) => {
            ctx.beginPath()
            ctx.moveTo(x - tw / 2, 905)
            ctx.lineTo(x - tw / 2, top + cap)
            ctx.lineTo(x, top)
            ctx.lineTo(x + tw / 2, top + cap)
            ctx.lineTo(x + tw / 2, 905)
            ctx.fill()
        }
        for (const s of [-1, 1]) {
            tower(cx + s * 86, 26, 610, 90)
            tower(cx + s * 190, 44, 700, 60)
            for (let i = 0; i < 4; i++) tower(cx + s * (108 + i * 19), 9, 748, 34)
            ctx.fillRect(Math.min(cx + s * 60, cx + s * 210), 790, 150, 60)
        }
        ctx.beginPath()
        ctx.moveTo(cx - 60, 850)
        ctx.lineTo(cx - 60, 690)
        ctx.quadraticCurveTo(cx - 56, 590, cx - 8, 566)
        ctx.lineTo(cx, 480)
        ctx.lineTo(cx + 8, 566)
        ctx.quadraticCurveTo(cx + 56, 590, cx + 60, 690)
        ctx.lineTo(cx + 60, 850)
        ctx.fill()
        ctx.fillStyle = "#000"
        for (let i = -2; i <= 2; i++) ctx.fillRect(cx + i * 21 - 3, 706, 6, 50)
        ctx.lineWidth = 3
        for (let y = 862; y < 905; y += 12) {
            ctx.beginPath()
            for (let x = cx - 210; x <= cx + 210; x += 6) ctx.lineTo(x, y + Math.sin(x * 0.06 + y) * 2.5)
            ctx.stroke()
        }
        ctx.restore()
        ctx.textAlign = "center"
        ctx.fillStyle = "#fff"
        ctx.font = `600 122px ${DISPLAY}`
        ctx.fillText("Nikola", cx, 268)
        ctx.fillText("Čučuković", cx, 382)
        ctx.font = `600 45px ${DISPLAY}`
        spaced(ctx, "FRONT-END DEVELOPER", cx, 1010, 7)
        ctx.font = `italic 400 48px ${DISPLAY}`
        ctx.fillText("Anno MMXXVI", cx, 1130)
        ctx.beginPath()
        for (const s of [-1, 1]) {
            ctx.moveTo(cx + s * 24, 1052)
            ctx.quadraticCurveTo(cx + s * 90, 1036, cx + s * 170, 1052)
            ctx.quadraticCurveTo(cx + s * 90, 1068, cx + s * 24, 1052)
        }
        ctx.arc(cx, 1052, 8, 0, 7)
        ctx.fill()
    }
    const blind = (ctx) => {
        // the joint, where the board bends away from the spine
        for (const [lw, a] of [[30, 0.18], [20, 0.25], [9, 0.3]]) {
            ctx.globalAlpha = a
            ctx.fillRect(22 - lw / 2, 0, lw, h)
        }
        ctx.globalAlpha = 0.75
        frame(ctx, 146, 5)
        frame(ctx, 30, 5)
        ctx.globalAlpha = 0.6
        arch(ctx)
        ctx.fill()
    }
    const wear = (ctx) => {
        const random = seeded(12)
        const spot = (x, y, r, light, alpha) => {
            const g = ctx.createRadialGradient(x, y, 0, x, y, r)
            g.addColorStop(0, `rgba(${light}, ${alpha})`)
            g.addColorStop(1, `rgba(${light}, 0)`)
            ctx.fillStyle = g
            ctx.fillRect(x - r, y - r, r * 2, r * 2)
        }
        const dark = "0, 0, 0"
        const pale = "255, 255, 255"
        // grime gathers under the metalwork and along the frames
        for (const x of [70, w - 70]) for (const y of [70, h - 70]) for (const r of [270, 190]) spot(x, y, r, dark, 0.8)
        for (const y of [h * 0.25, h * 0.75]) for (const r of [210, 150]) spot(w - 80, y, r, dark, 0.8)
        for (let i = 0; i < 26; i++) spot(random() * w, random() * h, 60 + random() * 170, dark, 0.12 + random() * 0.18)
        ctx.strokeStyle = "rgba(0, 0, 0, 0.2)"
        frame(ctx, 90, 74)
        // hands and shelves have rubbed the edges and a few places in between
        for (let i = 0; i < 260; i++) {
            const along = random()
            const deep = random() ** 3 * 30
            const [x, y] = [[along * w, deep], [along * w, h - deep], [w - deep, along * h]][i % 3]
            spot(x, y, 5 + random() * 22, pale, 0.2 + random() * 0.4)
        }
        for (let i = 0; i < 16; i++) spot(170 + random() * 680, 180 + random() * 980, 30 + random() * 80, pale, 0.08 + random() * 0.14)
        for (let i = 0; i < 46; i++) {
            const x = random() * w
            const y = random() * h
            const a = random() * 7
            const l = 14 + random() ** 3 * 190
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 + random() * 0.4})`
            ctx.lineWidth = 0.7 + random() * 1.3
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l)
            ctx.stroke()
        }
    }
    return tooling(w, h, small ? 1 : 2, { gilt, blind, wear })
}

// The spine, 256 across by 1024 along, ruled in gold beside each raised cord.
export const spineTexture = (cords, length) => {
    const w = 256
    const h = 1024
    const at = (z) => (z / length + 0.5) * h
    return tooling(w, h, 1, {
        gilt(ctx) {
            const edges = [-length / 2 + 0.15, ...cords, length / 2 - 0.15]
            for (const z of edges) for (const s of [-1, 1]) ctx.fillRect(0, at(z + s * 0.32) - 1.5, w, 3)
            ctx.lineWidth = 3
            for (let i = 1; i < edges.length; i++) {
                const y = at((edges[i] + edges[i - 1]) / 2)
                ctx.save()
                ctx.translate(w / 2, y)
                ctx.scale(1.3, 1)
                lozenge(ctx, 0, 0, 34)
                for (const [x, z] of [[0, -46], [0, 46], [-46, 0], [46, 0]]) lozenge(ctx, x, z, 9)
                ctx.restore()
            }
        },
        wear(ctx) {
            for (const z of cords) {
                ctx.fillStyle = "rgba(0, 0, 0, 0.4)"
                for (const s of [-1, 1]) ctx.fillRect(0, at(z + s * 0.24) - 6, w, 12)
            }
        },
    })
}

// ---- brushes for painting the ground of a spread, in world units ----------------

export const wash = (ctx, points, color, alpha = 0.5) => {
    ctx.save()
    ctx.fillStyle = color
    ctx.strokeStyle = color
    ctx.lineJoin = "round"
    const mid = (i) => [(points[i][0] + points[(i + 1) % points.length][0]) / 2, (points[i][1] + points[(i + 1) % points.length][1]) / 2]
    ctx.beginPath()
    ctx.moveTo(...mid(points.length - 1))
    points.forEach((p, i) => ctx.quadraticCurveTo(p[0], p[1], ...mid(i)))
    ctx.closePath()
    for (const [w, a] of [[0.5, 0.25], [0.24, 0.3], [0, 1]]) {
        ctx.globalAlpha = alpha * a
        ctx.lineWidth = w
        if (w) ctx.stroke()
        else ctx.fill()
    }
    // pigment gathers at the edge of a wash as it dries
    ctx.globalAlpha = alpha * 0.55
    ctx.lineWidth = 0.035
    ctx.stroke()
    ctx.restore()
}

export const field = (ctx, color, alpha = 0.6, inset = 0.35, seed = 3) => {
    const random = seeded(seed)
    const pts = []
    const n = 34
    for (let i = 0; i < n; i++) {
        const t = (i / n) * Math.PI * 2
        const sq = 1 / Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t)))
        const r = Math.min(sq, 1.22) * (0.965 + random() * 0.05)
        pts.push([Math.cos(t) * r * (9.35 - inset), -0.45 + Math.sin(t) * r * (5.45 - inset)])
    }
    wash(ctx, pts, color, alpha)
}

export const lane = (ctx, points, width, color = "#d9c08d", closed = false) => {
    ctx.save()
    ctx.lineCap = ctx.lineJoin = "round"
    const trace = () => {
        ctx.beginPath()
        points.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)))
        if (closed) ctx.closePath()
        ctx.stroke()
    }
    ctx.strokeStyle = "rgba(74,50,22,0.55)"
    ctx.lineWidth = width + 0.06
    trace()
    ctx.strokeStyle = color
    ctx.lineWidth = width
    trace()
    ctx.strokeStyle = "rgba(74,50,22,0.28)"
    ctx.setLineDash([0.35, 0.22, 0.1, 0.3])
    ctx.lineWidth = 0.02
    trace()
    ctx.restore()
}

// engraver's grass: small tufts and dots scattered in a rectangle
export const tufts = (ctx, count, seed, [x0, x1, z0, z1] = [-9, 9, -5.6, 4.7], color = "rgba(58,48,24,0.55)") => {
    const random = seeded(seed)
    ctx.save()
    ctx.strokeStyle = color
    ctx.lineWidth = 0.02
    ctx.beginPath()
    for (let i = 0; i < count; i++) {
        const x = x0 + random() * (x1 - x0)
        const z = z0 + random() * (z1 - z0)
        for (let j = -1; j <= 1; j++) {
            ctx.moveTo(x + j * 0.03, z)
            ctx.lineTo(x + j * 0.075, z - 0.1 - random() * 0.06)
        }
    }
    ctx.stroke()
    ctx.restore()
}

export const fallen = (ctx, count, seed, [x0, x1, z0, z1] = [-9, 9, -5.6, 4.7], colors = ["#b0572b", "#cf9433", "#a8452a"]) => {
    const random = seeded(seed)
    ctx.save()
    for (let i = 0; i < count; i++) {
        ctx.fillStyle = colors[Math.floor(random() * colors.length)]
        ctx.globalAlpha = 0.4 + random() * 0.5
        ctx.beginPath()
        ctx.ellipse(x0 + random() * (x1 - x0), z0 + random() * (z1 - z0), 0.055, 0.028, random() * 3, 0, 7)
        ctx.fill()
    }
    ctx.restore()
}
