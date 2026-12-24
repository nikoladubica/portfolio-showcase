import { createPortal } from "react-dom"

// A slip of paper pointing at `anchor` (a DOMRect). Rendered on <body>, because the
// leaf it belongs to scrolls and is transformed.
const Tooltip = ({ anchor, children }) => createPortal(
    <div role="tooltip" className="tooltip" style={{ left: anchor.left + anchor.width / 2, top: anchor.top - 8 }}>{children}</div>,
    document.body,
)

export default Tooltip
