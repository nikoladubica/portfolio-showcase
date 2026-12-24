const PATHS = {
    right: "M3 10h13M11 5l5 5-5 5",
    left: "M17 10H4M9 5l-5 5 5 5",
    out: "M5 15 15 5M7 5h8v8",
}

const Icon = ({ name }) => <svg className="icon" viewBox="0 0 20 20" aria-hidden="true"><path d={PATHS[name]} /></svg>

export default Icon
