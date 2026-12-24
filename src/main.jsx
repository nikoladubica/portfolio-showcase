import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import App from "./App"

// Only the weights/styles actually rendered are imported: Cormorant Garamond 600 and
// 400-italic (headings, signs, the 3D cover), EB Garamond 400 and 400-italic (text),
// UnifrakturCook 700 (blackletter headings, chapter titles printed on the 3D pages).
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cormorant-garamond/600.css"
import "@fontsource/eb-garamond/400.css"
import "@fontsource/eb-garamond/400-italic.css"
import "@fontsource/unifrakturcook/700.css"
import "@fontsource/libre-caslon-text/400.css"
import "@fontsource/libre-caslon-text/400-italic.css"
import "@fontsource/libre-caslon-text/700.css"

import "./index.css"

const appTree = (
    <StrictMode>
        <App />
    </StrictMode>
)

if (typeof window !== "undefined") {
    const target = document.getElementById("root")
    // Dev server never runs the prerender step (target starts empty), so a plain
    // mount is correct there. The production build ships prerendered markup in
    // dist/index.html, so the client must hydrate onto it instead of re-rendering.
    import.meta.env.DEV ? createRoot(target).render(appTree) : hydrateRoot(target, appTree)
}

export async function prerender() {
    const { renderToString } = await import("react-dom/server")
    return { html: renderToString(appTree) }
}
