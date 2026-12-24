import { PerspectiveCamera, Vector3 } from "three"
import { clamp } from "./random"

const FOV = 27
const TAN = Math.tan((FOV * Math.PI) / 360)

// A reader's head: every view is a point to look at, a direction to look from and an
// area that has to fit in the part of the window not covered by the text leaf.
export const createCamera = () => {
    const camera = new PerspectiveCamera(FOV, 1, 0.5, 260)
    const size = { w: 1, h: 1 }
    const free = { x: 0, y: 0, w: 1, h: 1 }
    // x, y, z, azimuth, tilt, log(distance), shift x, shift y
    const now = new Float64Array(8)
    const speed = new Float64Array(8)
    const goal = new Float64Array(8)
    const look = { az: 0, tilt: 0, zoom: 1 }
    const eased = { az: 0, tilt: 0, zoom: 1, px: 0, py: 0 }
    const pointer = { x: 0, y: 0 }
    const eye = new Vector3()
    const target = new Vector3()
    let view = null
    let pace = 2.4
    let fresh = true
    let furthest = 1.35

    const refit = () => {
        if (!view) return
        const phone = free.w < 620
        // beside an open leaf the clearing is squarer: come closer, let the edges run on
        const wide = free.w === size.w ? 1 : 0.86 + 0.14 * clamp((free.w / free.h - 1.1) / 0.6)
        const w = phone ? (view.wPhone || view.w * 0.6) * (1 + 0.3 * clamp(free.h / free.w - 1)) : view.w * wide
        const unitsPerPx = Math.max(w / free.w, view.h / free.h)
        // leaning back always goes far enough to see the whole spread
        furthest = Math.max(1.35, (view.w * 1.08) / free.w / unitsPerPx)
        const distance = (unitsPerPx * size.h) / (2 * TAN)
        goal.set([
            ...view.target, view.azimuth, view.tilt, Math.log(distance),
            free.x + free.w / 2 - size.w / 2, free.y + free.h / 2 - size.h / 2,
        ])
        if (fresh) {
            now.set(goal)
            speed.fill(0)
            fresh = false
        }
    }

    return {
        camera,
        look,
        resize(w, h) {
            size.w = w
            size.h = h
            camera.aspect = w / h
            refit()
        },
        setFree(rect) {
            Object.assign(free, rect)
            refit()
        },
        setView(next, { rate = 2.4, cut = false } = {}) {
            if (view === next) return
            view = next
            pace = rate
            if (cut) fresh = true
            look.az = look.tilt = 0
            look.zoom = 1
            refit()
        },
        turn(dx, dy) {
            look.az = clamp(look.az + dx, -0.85, 0.85)
            const base = view ? view.tilt : 0
            look.tilt = clamp(look.tilt + dy, 0.05 - base, 1.2 - base)
        },
        zoom(factor) {
            look.zoom = clamp(look.zoom * factor, 0.42, furthest)
        },
        lean(x, y) {
            pointer.x = x
            pointer.y = y
        },
        distance: () => Math.exp(now[5]) * eased.zoom,
        update(dt, still) {
            const steps = Math.max(1, Math.ceil(dt / 0.012))
            const h = dt / steps
            for (let s = 0; s < steps; s++) {
                for (let i = 0; i < 8; i++) {
                    speed[i] += (pace * pace * (goal[i] - now[i]) - 2 * pace * speed[i]) * h
                    now[i] += speed[i] * h
                }
            }
            const k = still ? 1 : 1 - Math.exp(-dt * 5)
            eased.az += (look.az - eased.az) * k
            eased.tilt += (look.tilt - eased.tilt) * k
            eased.zoom += (look.zoom - eased.zoom) * k
            const slow = 1 - Math.exp(-dt * 2)
            eased.px += ((still ? 0 : pointer.x) - eased.px) * slow
            eased.py += ((still ? 0 : pointer.y) - eased.py) * slow

            const az = now[3] + eased.az + eased.px * 0.05
            const tilt = clamp(now[4] + eased.tilt - eased.py * 0.025, 0.035, 1.35)
            const d = Math.exp(now[5]) * eased.zoom
            target.set(now[0], now[1], now[2])
            eye.set(Math.sin(az) * Math.cos(tilt), Math.sin(tilt), Math.cos(az) * Math.cos(tilt)).multiplyScalar(d).add(target)
            eye.y = Math.max(eye.y, 0.45)
            camera.position.copy(eye)
            camera.lookAt(target)
            camera.setViewOffset(size.w, size.h, -now[6], -now[7], size.w, size.h)
            camera.updateMatrixWorld()
        },
    }
}
