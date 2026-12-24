// Shown from first paint until the 3D book is ready. It is part of the prerendered
// HTML and only visible while <html> carries data-edition="book".
const Binding = ({ ready, onLeave }) => (
    <div className="binding" data-ready={ready} inert={ready}>
        <div className="binding__fog" aria-hidden="true"></div>
        <div className="binding__fog binding__fog--near" aria-hidden="true"></div>
        <div className="relative flex flex-col items-center text-center px-6">
            <svg viewBox="0 0 120 132" className="w-28 text-brass-400" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M8 130V62Q12 26 60 4q48 22 52 58v68Z" strokeWidth="2.4" />
                <path d="M60 18v14M46 62q0-22 14-30 14 8 14 30M42 62h36v16H42ZM34 100V60l5-16 5 16M76 60l5-16 5 16v40M16 100V80l7-14 7 14v20M90 100V80l7-14 7 14v20M30 82h60M14 100h92" />
                <path className="binding__water" d="M14 108q8-3 15 0t15 0 15 0 15 0 15 0 15 0M20 115q8-3 15 0t15 0 15 0 15 0 15 0M30 122q8-3 15 0t15 0 15 0 15 0" />
            </svg>
            <p className="font-display text-2xl text-paper-50 mt-5">Nikola Čučuković</p>
            <p className="font-serif italic text-md text-paper-200 mt-1">The book is being brought out of the fog.</p>
            <div className="binding__line" aria-hidden="true"></div>
            <button type="button" className="text-link text-paper-100" onClick={onLeave}>Read the plain edition instead</button>
        </div>
    </div>
)

export default Binding
