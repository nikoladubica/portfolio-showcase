import Icon from "./icon"

const LINKS = [
    { label: "GitHub", href: "https://github.com/nikoladubica" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/nikola-%C4%8Du%C4%8Dukovi%C4%87/" },
]

const ProfileLinks = () => (
    <ul className="profile-links">
        {LINKS.map((link) => (
            <li key={link.label}><a href={link.href} target="_blank" rel="noreferrer">{link.label} <Icon name="out" /></a></li>
        ))}
    </ul>
)

export default ProfileLinks
