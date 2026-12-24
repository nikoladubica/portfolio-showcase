// The front board: bottle-green leather with an old shopfront ruled on it in gold, and a
// small sketch of a Viennese façade at the foot, where a publisher would put his stamp.
// Drawn 1024 by 1331 with the spine at the left. It is not a picture of leather: `dye`
// colours the hide, `tooling` tells the shader where gold leaf (red) and bare tools
// (green) were pressed into it.
import { CanvasTexture } from "three"
import { PIGMENT } from "./palette"
import { seeded } from "./random"

const W = 1024
const H = 1331
const ROMAN = "'Libre Caslon Text', Georgia, serif"

// Text on canvas needs its webfont in memory first, or it is drawn in the fallback.
export const loadCoverLettering = () => Promise.all([
    document.fonts.load(`700 80px ${ROMAN}`, "ČUČUKOVIĆ"),
    document.fonts.load(`400 80px ${ROMAN}`, "NIKOLA"),
    document.fonts.load(`italic 400 80px ${ROMAN}`, "Front-End Developer"),
]).catch(() => null)

const sheet = (scale, ground, ink = "#fff") => {
    const el = document.createElement("canvas")
    el.width = W * scale
    el.height = H * scale
    const ctx = el.getContext("2d")
    ctx.fillStyle = ground
    ctx.fillRect(0, 0, el.width, el.height)
    ctx.scale(scale, scale)
    ctx.textAlign = "center"
    ctx.fillStyle = ctx.strokeStyle = ink
    return ctx
}

const texture = (ctx) => {
    const t = new CanvasTexture(ctx.canvas)
    t.anisotropy = 8
    return t
}

const spaced = (ctx, text, x, y, gap) => {
    const letters = [...text]
    const widths = letters.map((ch) => ctx.measureText(ch).width + gap)
    let at = x - (widths.reduce((s, w) => s + w, 0) - gap) / 2
    ctx.textAlign = "left"
    letters.forEach((ch, i) => {
        ctx.fillText(ch, at, y)
        at += widths[i]
    })
    ctx.textAlign = "center"
}

const box = (ctx, x, y, w, h, lw) => {
    ctx.lineWidth = lw
    ctx.strokeRect(x, y, w, h)
}

const line = (ctx, lw, x0, y0, x1, y1) => {
    ctx.lineWidth = lw
    ctx.beginPath()
    ctx.moveTo(x0, y0)
    ctx.lineTo(x1, y1)
    ctx.stroke()
}

const shopfront = (gold, dye) => {
    const left = 120
    const right = 924
    const middle = (left + right) / 2
    const fascia = 166
    const sill = 834
    const foot = 990

    // cornice and signboard
    for (const [y, out, lw] of [[120, 34, 5], [134, 26, 2], [148, 14, 2.5]]) line(gold, lw, left - out, y, right + out, y)
    dye.fillStyle = PIGMENT.signboard
    dye.fillRect(left, fascia, right - left, 172)
    box(gold, left, fascia, right - left, 172, 4)
    box(gold, left + 12, fascia + 12, right - left - 24, 148, 1.6)
    dye.font = gold.font = `700 87px ${ROMAN}`
    dye.fillStyle = PIGMENT.signShade
    for (let i = 7; i > 0; i--) spaced(dye, "ČUČUKOVIĆ", middle + i, fascia + 122 + i, 6)
    spaced(gold, "ČUČUKOVIĆ", middle, fascia + 122, 6)

    // pilasters
    const top = fascia + 186
    line(gold, 3, left, top, right, top)
    for (const x of [left, right - 44]) {
        box(gold, x, top, 44, foot - top, 3)
        for (const flute of [14, 30]) line(gold, 1.6, x + flute, top + 32, x + flute, foot - 36)
    }

    // the window, its top lights and the panels under it
    const x0 = left + 66
    const x1 = 668
    const third = (x1 - x0) / 3
    const head = top + 32
    dye.fillStyle = "rgba(240, 214, 150, 0.13)"
    dye.fillRect(x0, head, x1 - x0, sill - head)
    box(gold, x0, head, x1 - x0, sill - head, 4)
    line(gold, 2.5, x0, head + 100, x1, head + 100)
    for (let i = 1; i < 6; i++) line(gold, 2, x0 + (third * i) / 2, head, x0 + (third * i) / 2, head + 100)
    for (const i of [1, 2]) {
        line(gold, 2, x0 + third * i, head + 100, x0 + third * i, head + 160)
        line(gold, 2, x0 + third * i, sill - 80, x0 + third * i, sill)
    }
    gold.font = `400 38px ${ROMAN}`
    spaced(gold, "NIKOLA", (x0 + x1) / 2, head + 228, 10)
    gold.font = `italic 400 34px ${ROMAN}`
    gold.fillText("Front-End Developer", (x0 + x1) / 2, head + 295)
    for (let i = 0; i < 3; i++) box(gold, x0 + 8 + i * third, sill + 30, third - 16, foot - sill - 56, 2.2)

    // the door
    const d0 = 700
    const d1 = right - 66
    dye.fillRect(d0 + 24, head + 112, d1 - d0 - 48, 282)
    box(gold, d0, head, d1 - d0, foot - head, 4)
    line(gold, 2.5, d0, head + 80, d1, head + 80)
    box(gold, d0 + 24, head + 112, d1 - d0 - 48, 282, 2.4)
    line(gold, 3, d0 + 34, head + 416, d1 - 34, head + 416)
    box(gold, d0 + 24, head + 438, d1 - d0 - 48, foot - head - 464, 2.2)
    gold.beginPath()
    gold.arc(d0 + 14, head + 414, 6, 0, 7)
    gold.fill()

    line(gold, 5, left - 34, foot, right + 34, foot)
}

// Am Hof 2 in Vienna, today the Park Hyatt, drawn after its real front: x is measured from
// the middle of the façade, y down from the flags to the pavement at 1230.
const palace = (ctx, x, y, scale) => {
    const random = seeded(7)
    const shake = (n) => (random() - 0.5) * n
    ctx.save()
    ctx.translate(x, y - 1230 * scale)
    ctx.scale(scale, scale)
    ctx.lineCap = ctx.lineJoin = "round"
    const bold = 11.5
    const thin = 4.4
    // a ruled pen in a quick hand: nearly straight, running a little past the corners
    const pen = (lw, ...points) => {
        ctx.lineWidth = lw
        ctx.beginPath()
        for (let i = 1; i < points.length; i++) {
            const [ax, ay] = points[i - 1]
            const [bx, by] = points[i]
            const over = 5 / Math.max(1, Math.hypot(bx - ax, by - ay))
            ctx.moveTo(ax - (bx - ax) * over, ay - (by - ay) * over)
            ctx.quadraticCurveTo((ax + bx) / 2 + shake(5), (ay + by) / 2 + shake(5), bx + (bx - ax) * over, by + (by - ay) * over)
        }
        ctx.stroke()
    }
    const level = (lw, half, h) => pen(lw, [-half, h], [half, h])
    const pane = (cx, top, w, h, bars) => {
        pen(thin, [cx - w / 2, top], [cx + w / 2, top], [cx + w / 2, top + h], [cx - w / 2, top + h], [cx - w / 2, top])
        if (bars) {
            pen(thin * 0.8, [cx, top], [cx, top + h])
            pen(thin * 0.8, [cx - w / 2, top + h * 0.4], [cx + w / 2, top + h * 0.4])
        }
    }
    const both = (fn) => [-1, 1].forEach(fn)

    // roof and attic, kept clear of the pediment in front of them
    ctx.save()
    ctx.beginPath()
    ctx.rect(-900, 0, 1800, 1300)
    ctx.moveTo(-500, 512)
    ctx.lineTo(0, 318)
    ctx.lineTo(500, 512)
    ctx.closePath()
    ctx.clip("evenodd")
    pen(bold, [-702, 345], [-492, 240], [492, 240], [702, 345])
    level(bold, 704, 345)
    both((s) => pen(bold, [s * 702, 345], [s * 726, 445], [s * 718, 512]))
    level(thin, 726, 445)
    for (let i = -8; i <= 8; i++) pen(thin * 0.8, [i * 58, 244], [i * 76, 342])
    both((s) => {
        for (const cx of [605, 470]) pane(s * cx, 366, 46, 44)
        for (const cx of [620, 545]) pane(s * cx, 466, 46, 40)
        // the sculpted groups on the shoulders of the pediment
        pen(thin, [s * 424, 452], [s * 428, 398], [s * 404, 384], [s * 392, 402], [s * 372, 380], [s * 352, 392], [s * 338, 384], [s * 336, 440])
        pen(thin, [s * 408, 440], [s * 396, 410], [s * 380, 436], [s * 362, 402], [s * 350, 432])
        // flags
        pen(thin, [s * 396, 240], [s * 396, 74])
    })
    for (const cx of [-396, 396]) {
        ctx.beginPath()
        ctx.moveTo(cx, 80)
        ctx.quadraticCurveTo(cx + 24, 66, cx + 44, 84)
        ctx.quadraticCurveTo(cx + 60, 96, cx + 78, 86)
        ctx.lineTo(cx + 74, 130)
        ctx.quadraticCurveTo(cx + 40, 146, cx, 126)
        ctx.fill()
    }
    ctx.restore()

    // pediment with its oval window
    pen(bold, [-482, 506], [0, 330], [482, 506])
    pen(thin, [-400, 500], [0, 362], [400, 500])
    for (const [rx, ry, lw] of [[24, 34, thin], [44, 54, bold * 0.8]]) {
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.ellipse(0, 446, rx, ry, 0, 0, 7)
        ctx.stroke()
    }

    // walls and the lines that divide the floors
    level(bold, 750, 514)
    level(thin, 740, 534)
    both((s) => {
        pen(bold, [s * 728, 534], [s * 728, 1230])
        pen(thin, [s * 430, 534], [s * 430, 985])
    })
    level(thin, 728, 660)
    level(thin, 728, 694)
    level(bold * 0.8, 404, 880)
    both((s) => pen(thin, [s * 262, 985], [s * 728, 985]))

    // windows, floor by floor
    for (const cx of [-605, -477, -321, -161, 0, 161, 321, 477, 605]) {
        pane(cx, 574, 54, 68)
        pane(cx, 732, 58, 106, true)
        if (Math.abs(cx) !== 0) pane(cx, 908, 54, 62)
        if (Math.abs(cx) > 300) {
            pane(cx, 1050, 62, 116, true)
            pen(thin, [cx - 52, 1030], [cx - 30, 1006], [cx + 30, 1006], [cx + 52, 1030])
        }
    }
    // paired pilasters
    for (const cx of [59, 103, 221, 265, 381]) {
        both((s) => {
            pen(thin, [s * cx - 11, 700], [s * cx - 11, 872])
            pen(thin, [s * cx + 11, 700], [s * cx + 11, 872])
        })
    }
    // rusticated stone at street level
    both((s) => {
        for (const h of [1070, 1120, 1170]) {
            for (const [a, b] of [[668, 722], [520, 562], [374, 432]]) pen(thin * 0.8, [s * a, h], [s * b, h])
        }
    })

    // portico: two reclining figures, a beam, four columns, three doors
    both((s) => {
        ctx.beginPath()
        ctx.moveTo(s * 24, 980)
        ctx.quadraticCurveTo(s * 28, 924, s * 52, 924)
        ctx.quadraticCurveTo(s * 72, 926, s * 74, 946)
        ctx.quadraticCurveTo(s * 116, 940, s * 142, 980)
        ctx.closePath()
        ctx.fill()
    })
    pen(bold, [-264, 986], [264, 986], [250, 1028], [-250, 1028], [-264, 986])
    both((s) => {
        for (const cx of [230, 98]) {
            pen(bold * 0.8, [s * cx - 15, 1034], [s * cx - 19, 1226])
            pen(bold * 0.8, [s * cx + 15, 1034], [s * cx + 19, 1226])
            pen(thin * 0.8, [s * cx, 1044], [s * cx, 1220])
        }
        pane(s * 163, 1052, 56, 62)
        pane(s * 163, 1136, 46, 92)
    })
    ctx.fillRect(-50, 1116, 100, 114)
    pane(0, 1050, 100, 62)
    level(bold, 800, 1232)
    ctx.restore()
}

// The same front for phones, where the full drawing would close up into a blur: only
// what the eye keeps of it, in heavier line.
const palaceInBrief = (ctx, x, y, scale) => {
    ctx.save()
    ctx.translate(x, y - 1230 * scale)
    ctx.scale(scale, scale)
    ctx.lineCap = ctx.lineJoin = "round"
    const draw = (lw, ...points) => {
        ctx.lineWidth = lw
        ctx.beginPath()
        points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)))
        ctx.stroke()
    }
    // roof and attic, stopping at the pediment
    for (const s of [-1, 1]) draw(15, [s * 712, 372], [s * 722, 520])
    draw(17, [-300, 372], [-716, 372], [-520, 226], [520, 226], [716, 372], [300, 372])
    for (const cx of [-420, 420]) {
        draw(13, [cx, 226], [cx, 60])
        ctx.fillRect(cx, 60, 104, 66)
    }
    for (const cx of [-390, -195, 0, 195, 390]) draw(10, [cx, 236], [cx * 1.12, cx ? 330 : 280])
    draw(20, [-500, 520], [0, 330], [500, 520])
    ctx.beginPath()
    ctx.ellipse(0, 452, 34, 40, 0, 0, 7)
    ctx.fill()
    // walls and floors
    draw(20, [-750, 520], [750, 520])
    for (const s of [-1, 1]) draw(17, [s * 716, 520], [s * 716, 1222])
    draw(11, [-716, 700], [716, 700])
    draw(11, [-716, 960], [716, 960])
    for (const cx of [-590, -400, -200, 0, 200, 400, 590]) {
        ctx.fillRect(cx - 32, 572, 64, 80)
        ctx.fillRect(cx - 34, 752, 68, 150)
        if (Math.abs(cx) > 300) ctx.fillRect(cx - 34, 1030, 68, 126)
    }
    // portico
    draw(24, [-272, 1000], [272, 1000])
    for (const cx of [-236, -98, 98, 236]) draw(26, [cx, 1022], [cx, 1216])
    ctx.fillRect(-46, 1070, 92, 150)
    draw(22, [-810, 1230], [810, 1230])
    ctx.restore()
}

export const paintCover = (small) => {
    const scale = small ? 1 : 2
    const dye = sheet(scale, PIGMENT.bottleGreen)
    const gold = sheet(scale, "#000")
    const blind = sheet(scale, "#000", "#b3b3b3")

    shopfront(gold, dye)
    if (small) palaceInBrief(gold, 522, 1244, 0.2)
    else palace(gold, 522, 1246, 0.198)
    box(gold, 58, 58, W - 104, H - 116, 2.4)
    box(blind, 44, 44, W - 76, H - 88, 5)

    for (const [ctx, channel] of [[gold, "#f00"], [blind, "#0f0"]]) {
        ctx.setTransform(1, 0, 0, 1, 0, 0)
        ctx.globalCompositeOperation = "multiply"
        ctx.fillStyle = channel
        ctx.fillRect(0, 0, W * scale, H * scale)
    }
    gold.globalCompositeOperation = "lighter"
    gold.drawImage(blind.canvas, 0, 0)
    return { tooling: texture(gold), dye: texture(dye) }
}
