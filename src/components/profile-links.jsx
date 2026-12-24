const LINKS = [
    { label: "GitHub", href: "https://github.com/nikoladubica" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/nikola-%C4%8Du%C4%8Dukovi%C4%87/" },
]

const ProfileLinks = () => (
    <ul className="flex flex-wrap gap-x-5 gap-y-2">
        {LINKS.map((link) => (
            <li key={link.label}><a href={link.href} target="_blank" rel="noreferrer">{link.label} <span aria-hidden="true">↗</span></a></li>
        ))}
    </ul>
)

export default ProfileLinks
