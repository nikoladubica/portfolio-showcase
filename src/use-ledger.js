import { useEffect, useState } from "react"

export const GITHUB_USER = "nikoladubica"
// Public, CORS-enabled proxy that scrapes GitHub's contribution calendar and
// returns it as JSON. `?y=last` = the rolling last 365 days.
const API = `https://github-contributions-api.jogruber.de/v4/${GITHUB_USER}?y=last`

// A cell with no real contribution behind it (leading week padding / fallback).
const PAD = { level: 0 }
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

// Parse GitHub's "YYYY-MM-DD" as local midnight so the weekday/month never
// shift a day in negative-offset timezones (bare `new Date("YYYY-MM-DD")` is UTC).
const parseDate = (iso) => new Date(`${iso}T00:00:00`)
export const formatDay = (iso) =>
    parseDate(iso).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" })

// Deterministic stylised contribution grid, 53 weeks x 7 days. Seeded so it renders
// identically every time; shown while the live data loads or if the fetch fails.
const illustrative = (() => {
    let seed = 1847
    const rand = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff
        return seed / 0x7fffffff
    }
    return Array.from({ length: 53 }, () =>
        Array.from({ length: 7 }, (_, d) => {
            const r = rand()
            const level = r < 0.42 ? 0 : r < 0.66 ? 1 : r < 0.84 ? 2 : r < 0.95 ? 3 : 4
            return { level: (d === 0 || d === 6) && r < 0.6 ? Math.max(0, level - 1) : level }
        }))
})()

// Turn the flat, day-by-day contribution list into columns of weeks (Sun to Sat),
// padding the leading partial week with empty cells the way GitHub does.
const toWeeks = (contributions) => {
    const weeks = []
    const starts = []
    for (const day of contributions) {
        const dow = parseDate(day.date).getDay()
        if (dow === 0 || weeks.length === 0) {
            weeks.push(new Array(7).fill(PAD))
            starts.push(day.date)
        }
        weeks[weeks.length - 1][dow] = { level: day.level, count: day.count, date: day.date }
    }
    // A month is labelled only over the week in which it begins. The first is dropped:
    // it is usually a sliver that would collide with the second.
    const months = starts.map((date, i) => {
        const m = parseDate(date).getMonth()
        return i > 0 && m !== parseDate(starts[i - 1]).getMonth() ? MONTHS[m] : ""
    })
    return { weeks, months }
}

export const useLedger = () => {
    const [ledger, setLedger] = useState({ weeks: illustrative, months: [], total: null })
    useEffect(() => {
        let active = true
        fetch(API)
            .then((res) => {
                if (!res.ok) throw new Error(`GitHub proxy returned ${res.status}`)
                return res.json()
            })
            .then((data) => {
                if (active) setLedger({ ...toWeeks(data.contributions), total: data.total?.lastYear ?? null })
            })
            .catch(() => {
                // Keep the illustrative grid already in state.
            })
        return () => {
            active = false
        }
    }, [])
    return ledger
}
