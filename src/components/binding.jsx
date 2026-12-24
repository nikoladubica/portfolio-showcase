// Shown from first paint until the 3D book is ready. It is part of the prerendered
// HTML and only visible while <html> carries data-edition="book".
const Binding = ({ ready, onLeave }) => (
    <div className="binding" data-ready={ready} inert={ready}>
        <div className="binding__fog" aria-hidden="true"></div>
        <div className="binding__fog binding__fog--near" aria-hidden="true"></div>
        <div className="relative flex flex-col items-center text-center px-6">
            <svg viewBox="0 0 120 120" className="w-28 text-brass-400" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 10h112M7 15h106M10 20h100v20H10ZM4 114h112" strokeWidth="2.4" />
                <path d="M10 40v74M18 40v74M102 40v74M110 40v74M26 48h44v40H26ZM26 58h44M37 48v10M48 48v10M59 48v10M26 94h12v14H26ZM42 94h12v14H42ZM58 94h12v14H58ZM76 48h20v66H76ZM76 57h20M80 62h12v24H80ZM80 94h12v14H80Z" />
                <path d="M24 30h72" strokeWidth="5" />
            </svg>
            <p className="font-display text-2xl text-paper-50 mt-5">Nikola Čučuković</p>
            <p className="font-serif italic text-md text-paper-200 mt-1">The book is being brought out of the fog.</p>
            <div className="binding__line" aria-hidden="true"></div>
            <button type="button" className="text-link text-paper-100" onClick={onLeave}>Read the plain edition instead</button>
        </div>
    </div>
)

export default Binding
