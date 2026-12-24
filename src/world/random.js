// Seeded randomness, so the same leaves fall in the same book for everyone.
export const seeded = (seed) => {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))
export const lerp = (a, b, t) => a + (b - a) * t
export const smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a))
    return t * t * (3 - 2 * t)
}
// a sheet of stiff paper: springs up, overshoots a little, settles
export const springOut = (t) => {
    if (t <= 0) return 0
    if (t >= 1) return 1
    return 1 - Math.pow(2, -9 * t) * Math.cos(t * 9.5) * (1 - t)
}
