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

export const coverTexture = () => {
    const w = 1024
    const h = 1331
    const el = canvas(w, h)
    const ctx = el.getContext("2d")
    const random = seeded(12)
    const base = ctx.createRadialGradient(w / 2, h * 0.45, 60, w / 2, h / 2, h * 0.75)
    base.addColorStop(0, "#7a3024")
    base.addColorStop(1, "#451711")
    ctx.fillStyle = base
    ctx.fillRect(0, 0, w, h)
    // leather: pores, creases, rubbed edges
    for (let i = 0; i < 9000; i++) {
        ctx.fillStyle = random() < 0.5 ? "rgba(20,4,2,0.12)" : "rgba(230,150,110,0.05)"
        ctx.beginPath()
        ctx.arc(random() * w, random() * h, 0.6 + random() * 2.2, 0, 7)
        ctx.fill()
    }
    const gilt = ctx.createLinearGradient(0, 0, w, h)
    gilt.addColorStop(0, "#f3dc9c")
    gilt.addColorStop(0.35, "#c39a47")
    gilt.addColorStop(0.55, "#f7e6b4")
    gilt.addColorStop(1, "#a97f33")
    ctx.strokeStyle = gilt
    ctx.fillStyle = gilt
    const frame = (inset, lw) => {
        ctx.lineWidth = lw
        ctx.strokeRect(inset, inset, w - inset * 2, h - inset * 2)
    }
    frame(46, 7)
    frame(62, 2)
    frame(118, 2)
    frame(128, 4)
    // rolled border of lozenges between the frames
    const lozenge = (x, y, s) => {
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
    ctx.lineWidth = 2
    for (let x = 90; x <= w - 88; x += (w - 180) / 18) { lozenge(x, 90, 17); lozenge(x, h - 90, 17) }
    for (let y = 90 + 48; y <= h - 110; y += (h - 180) / 24) { lozenge(90, y, 17); lozenge(w - 90, y, 17) }

    // pointed arch, and through it the towers in the fog
    const cx = w / 2
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(cx - 210, 905)
    ctx.lineTo(cx - 210, 690)
    ctx.quadraticCurveTo(cx - 200, 520, cx, 430)
    ctx.quadraticCurveTo(cx + 200, 520, cx + 210, 690)
    ctx.lineTo(cx + 210, 905)
    ctx.closePath()
    ctx.lineWidth = 7
    ctx.stroke()
    ctx.clip()
    ctx.fillStyle = "rgba(20,6,4,0.35)"
    ctx.fillRect(cx - 210, 420, 420, 500)
    ctx.fillStyle = gilt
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
    ctx.fillStyle = "#4a1812"
    for (let i = -2; i <= 2; i++) ctx.fillRect(cx + i * 21 - 3, 706, 6, 50)
    ctx.lineWidth = 3
    for (let y = 862; y < 905; y += 12) {
        ctx.beginPath()
        for (let x = cx - 210; x <= cx + 210; x += 6) ctx.lineTo(x, y + Math.sin(x * 0.06 + y) * 2.5)
        ctx.stroke()
    }
    ctx.restore()

    ctx.textAlign = "center"
    ctx.fillStyle = gilt
    ctx.shadowColor = "rgba(20,4,2,0.75)"
    ctx.shadowOffsetY = 3
    ctx.shadowBlur = 2
    ctx.font = `600 122px ${DISPLAY}`
    ctx.fillText("Nikola", cx, 268)
    ctx.fillText("Čučuković", cx, 382)
    ctx.font = `600 45px ${DISPLAY}`
    spaced(ctx, "FRONT-END DEVELOPER", cx, 1010, 7)
    ctx.font = `italic 400 48px ${DISPLAY}`
    ctx.fillText("Anno MMXXVI", cx, 1130)
    ctx.shadowColor = "transparent"
    ctx.beginPath()
    for (const s of [-1, 1]) {
        ctx.moveTo(cx + s * 24, 1052)
        ctx.quadraticCurveTo(cx + s * 90, 1036, cx + s * 170, 1052)
        ctx.quadraticCurveTo(cx + s * 90, 1068, cx + s * 24, 1052)
    }
    ctx.arc(cx, 1052, 8, 0, 7)
    ctx.fill()
    return finish(el)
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
