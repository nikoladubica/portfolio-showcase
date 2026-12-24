// Two editions of the same text: "book" (the 3D pop-up world) and "plain" (an
// illustrated page). The inline script in index.html picks one before first paint by
// setting data-edition on <html>; everything here reads and changes that attribute.
import { useSyncExternalStore } from "react"
import { readRoute } from "./data/places"

const CHANGE = "editionchange"

const listen = (event) => (notify) => {
    window.addEventListener(event, notify)
    return () => window.removeEventListener(event, notify)
}

const onEdition = listen(CHANGE)
const onHash = listen("hashchange")

export const setEdition = (edition, { remember = true } = {}) => {
    if (edition === "book") document.documentElement.dataset.edition = "book"
    else delete document.documentElement.dataset.edition
    if (remember) {
        try {
            localStorage.setItem("edition", edition)
        } catch {
            // private browsing: the choice simply lasts for this visit
        }
    }
    window.dispatchEvent(new Event(CHANGE))
}

export const useEdition = () =>
    useSyncExternalStore(onEdition, () => document.documentElement.dataset.edition || "plain", () => "plain")

export const useHasWebgl = () =>
    useSyncExternalStore(onEdition, () => document.documentElement.dataset.webgl !== "none", () => false)

const useHash = () => useSyncExternalStore(onHash, () => window.location.hash, () => "")

export const useRoute = () => {
    const hash = useHash()
    return { hash, ...readRoute(hash) }
}

// The running 3D world, when there is one. Set by components/stage.jsx.
export const bridge = { world: null }
