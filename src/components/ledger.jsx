import { useEffect, useRef, useState } from "react"
import { formatDay, GITHUB_USER } from "../use-ledger"
import SectionHead from "./section-head"
import Tooltip from "./tooltip"

const Ledger = ({ ledger }) => {
    const { weeks, months, total } = ledger
    const [hover, setHover] = useState(null)
    const scroller = useRef(null)
    const live = total != null

    // On narrow leaves the year overflows; open it at the present.
    useEffect(() => {
        const el = scroller.current
        const toEnd = () => { el.scrollLeft = el.scrollWidth }
        toEnd()
        const watch = new ResizeObserver(toEnd)
        watch.observe(el)
        return () => watch.disconnect()
    }, [weeks])

    return (
        <section id="ledger" className="mt-7">
            <SectionHead
                heading="A Year of Contributions"
                description={live
                    ? `${total.toLocaleString("en-GB")} contributions entered into the record this twelvemonth.`
                    : "An illustrative plate - the live record is being fetched from GitHub."}
            />
            <p className="mb-4">In the harbour, each window along the quay is one of these days. The brighter it burns, the more was made.</p>
            <div className="windows" ref={scroller} tabIndex={0} role="img" aria-label={live ? `Calendar of ${total} GitHub contributions over the last year` : "Illustrative contribution calendar"}>
                <div className="windows__grid" data-live={live}>
                    {weeks.map((days, w) => (
                        <div key={w}>
                            {days.map((cell, d) => (
                                <span
                                    key={d}
                                    data-level={cell.level}
                                    onMouseEnter={cell.date ? (e) => setHover({ rect: e.currentTarget.getBoundingClientRect(), cell }) : undefined}
                                    onMouseLeave={cell.date ? () => setHover(null) : undefined}
                                />
                            ))}
                            <small>{months[w] || ""}</small>
                        </div>
                    ))}
                </div>
            </div>
            {hover && (
                <Tooltip anchor={hover.rect}>
                    {formatDay(hover.cell.date)}<br />
                    <strong>{hover.cell.count} contribution{hover.cell.count === 1 ? "" : "s"}</strong>
                </Tooltip>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-sm">
                <span className="windows__key" aria-hidden="true">Dark {[0, 1, 2, 3, 4].map((l) => <span key={l} data-level={l} />)} bright</span>
                <a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noreferrer">View on GitHub <span aria-hidden="true">↗</span></a>
            </div>
        </section>
    )
}

export default Ledger
