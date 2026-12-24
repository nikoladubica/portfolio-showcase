import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { setEdition, useEdition, useRoute } from "./edition"
import { useLedger } from "./use-ledger"
import Binding from "./components/binding"
import Masthead from "./components/masthead"
import Leaf from "./components/leaf"
import About from "./components/about"
import Works from "./components/works"
import Skills from "./components/skills"
import OpenSource from "./components/open-source"
import Ledger from "./components/ledger"
import Contact from "./components/contact"
import Colophon from "./components/colophon"

const Stage = lazy(() => import("./components/stage"))

const App = () => {
    const edition = useEdition()
    const route = useRoute()
    const ledger = useLedger()
    const [folded, setFolded] = useState(false)
    const [ready, setReady] = useState(false)
    const book = edition === "book"
    const mainRef = useRef(null)
    const lastHash = useRef(null)

    // Turning to a place moves reading position and focus with it.
    useEffect(() => {
        if (!book) {
            lastHash.current = null
            return
        }
        const first = lastHash.current === null
        const moved = lastHash.current !== route.hash
        lastHash.current = route.hash
        if (!moved) return
        const leaf = mainRef.current.querySelector("[data-leaf]:not([hidden])")
        const target = leaf ? document.getElementById(route.hash.slice(1)) : null
        const scroller = leaf?.querySelector("[data-scroll]")
        if (scroller) {
            const inside = target && target !== leaf && scroller.contains(target)
            scroller.scrollTop = inside ? target.offsetTop - 16 : 0
        }
        if (first) return
        const heading = (target || leaf)?.querySelector("[data-heading]") || mainRef.current.querySelector("[data-heading]")
        heading?.focus({ preventScroll: true })
    }, [book, route.hash])

    // Leaving the 3D world, for whatever reason, keeps the reader at the same place.
    const leave = (options) => {
        setReady(false)
        setEdition("plain", options)
        requestAnimationFrame(() => document.getElementById(route.hash.slice(1))?.scrollIntoView())
    }

    const props = (index) => ({ index, book, folded, onFold: setFolded, route })

    return (
        <>
            <a className="skip-link" href="#works">Skip to projects</a>
            <Masthead route={route} book={book} onLeave={() => leave()} />
            <main ref={mainRef}>
                <Binding ready={ready} onLeave={() => leave()} />
                {book && (
                    <Suspense fallback={null}>
                        <Stage
                            route={route}
                            folded={folded}
                            weeks={ledger.weeks}
                            onReady={() => setReady(true)}
                            onFail={() => leave({ remember: false })}
                        />
                    </Suspense>
                )}
                <Leaf {...props(0)}><About book={book} route={route} /></Leaf>
                <Leaf {...props(1)}><Works book={book} focus={route.focus} /></Leaf>
                <Leaf {...props(2)}><Skills book={book} /></Leaf>
                <Leaf {...props(3)}>
                    <OpenSource book={book} />
                    <Ledger ledger={ledger} book={book} />
                </Leaf>
                <Leaf {...props(4)}>
                    <Contact />
                    <Colophon />
                </Leaf>
            </main>
        </>
    )
}

export default App
