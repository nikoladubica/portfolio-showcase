import { StrictMode } from "react"
import { createRoot, hydrateRoot } from "react-dom/client"
import App from "./App"

// Only the weights/styles actually rendered are imported. Libre Caslon Text: names,
// headings and the 3D cover. Cabin: reading text, menu, buttons and labels. Cormorant
// Garamond and UnifrakturCook are only printed on the pages of the 3D book.
import "@fontsource/cormorant-garamond/400-italic.css"
import "@fontsource/cormorant-garamond/600.css"
import "@fontsource/unifrakturcook/700.css"
import "@fontsource/libre-caslon-text/400.css"
import "@fontsource/libre-caslon-text/400-italic.css"
import "@fontsource/libre-caslon-text/700.css"
import "@fontsource-variable/cabin/wght.css"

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
