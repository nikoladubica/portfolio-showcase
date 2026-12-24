import { stats } from "../data/projects"
import { setEdition, useHasWebgl } from "../edition"
import Icon from "./icon"
import Menu from "./menu"
import ProfileLinks from "./profile-links"

// The shopfront: name board, menu, window and door. A page wide in the plain edition,
// one shop wide on the leaf beside the 3D book.
const About = ({ book, route }) => {
    const webgl = useHasWebgl()
    return (
        <>
            <div className="shop">
                <div className="shop__cornice" aria-hidden="true"></div>
                <div className="shop__front">
                    <div className="board frame"><h1 data-heading tabIndex={-1}>Nikola Čučuković</h1></div>
                    {!book && <Menu label="Main" current={Math.max(route.index, 0)} />}
                    <div className="shop__row">
                        <div className="shop__left">
                            <div className="window frame">
                                <svg className="gilt" viewBox="0 0 640 142" role="img" aria-label="Front-End Developer">
                                    <path id="gilt-arc" d="M36 122Q320 6 604 122" fill="none" />
                                    <text textAnchor="middle"><textPath href="#gilt-arc" startOffset="50%">FRONT-END DEVELOPER</textPath></text>
                                    <path className="gilt__line" d="M236 122h72M332 122h72M320 114l8 8-8 8-8-8z" />
                                </svg>
                                <p className="window__lead">I am a developer who builds web apps that are fast to load and pleasant to use.</p>
                                <p className="window__more">What pulled me into front-end work was that it sits exactly between two things I love: design, and making things&nbsp;- which, over time, turned into programming. I love turning a rough idea into something people click on every day.</p>
                                <div className="acts">
                                    <a className="btn btn--solid" href="#works">See the work <Icon name="right" /></a>
                                    <a className="btn btn--outline" href="#contact">Make contact</a>
                                    {!book && webgl && <button type="button" className="btn btn--quiet" onClick={() => setEdition("book")}>Open the 3D book</button>}
                                </div>
                            </div>
                            <div className="risers" aria-hidden="true"><i className="frame"></i><i className="frame"></i><i className="frame"></i></div>
                        </div>
                        <div className="door">
                            <div className="door__glass"><img src="/img/profile.jpg" alt="Nikola Čučuković" width="576" height="576" /></div>
                            <div className="door__rail" aria-hidden="true"></div>
                            <p className="door__foot frame">Zrenjanin, Serbia</p>
                        </div>
                    </div>
                </div>
                <div className="shop__plinth" aria-hidden="true"></div>
            </div>
            {book && (
                <>
                    <dl className="figures">
                        {stats.map((stat) => (
                            <div key={stat.lab}>
                                <dt>{stat.lab}</dt>
                                <dd>{stat.val}</dd>
                            </div>
                        ))}
                    </dl>
                    <ProfileLinks />
                </>
            )}
        </>
    )
}

export default About
