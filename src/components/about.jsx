import { stats } from "../data/projects"
import ProfileLinks from "./profile-links"

const About = () => (
    <>
        <div className="intro flex items-end gap-5 mb-5">
            <div className="flex-1 min-w-0">
                <h1 className="font-display font-semibold text-3xl leading-[0.95] text-ink-900" data-heading tabIndex={-1}>Nikola Čučuković</h1>
                <p className="font-display italic text-lg leading-tight text-oxblood-600 mt-2">Front-End Developer</p>
            </div>
            <img className="portrait" src="/img/profile.jpg" alt="Nikola Čučuković" width="220" height="264" />
        </div>
        <p className="dropcap text-md leading-[1.5]">
            I am a developer who builds web apps that are fast to load and pleasant to use. What pulled me into front-end work was that it sits exactly between two things I love: design, and making things - which, over time, turned into programming. I love turning a rough idea into something people click on every day.
        </p>
        <div className="flex flex-wrap gap-3 my-5">
            <a className="btn btn--solid" href="#works">See the work</a>
            <a className="btn btn--outline" href="#contact">Make contact</a>
        </div>
        <ProfileLinks />
        <dl className="figures">
            {stats.map((stat) => (
                <div key={stat.lab}>
                    <dt>{stat.lab}</dt>
                    <dd>{stat.val}</dd>
                </div>
            ))}
        </dl>
        <p className="text-sm text-ink-500 mt-5">Anno MMXXVI, Zrenjanin, Serbia</p>
    </>
)

export default About
