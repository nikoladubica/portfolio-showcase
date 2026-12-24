// Pigments and weather for the pop-up world.
//
// The visual direction, kept in one place so every chapter is held to it:
//   Place     a leather book on the counter of an old shop, after closing time.
//   Material  one paper: engraved in ink, washed in watercolour, cream at the cut edges.
//             Only the binding, the counter and its brass take a shine.
//   Light     low, warm and always behind the scenery; cool mist in front of it.
//   Time      a single autumn day passes through the book, dawn to night.
//   Water     one river leaves each page and enters the next.
//   Camera    a reader leaning over the page: low, slow, never through anything.
import { Color, ColorManagement, Vector3 } from "three"

// Must run before the first Color is mixed: pigments are used exactly as written.
ColorManagement.enabled = false

export const PIGMENT = {
    paper: "#efe2c4",
    cream: "#f6ecd4",
    ink: "#2a221a",
    limestone: "#dcc48f",
    limestonePale: "#e8d8b0",
    limestoneDark: "#b99a63",
    parliament: "#dccfb2",
    parliamentShade: "#bcae92",
    domeRed: "#8a4a36",
    slate: "#6d6a66",
    slateWarm: "#8a7660",
    thatch: "#a98a52",
    timber: "#5d432c",
    timberPale: "#8d6b45",
    oxblood: "#8c3227",
    russet: "#b0572b",
    ochre: "#cf9433",
    amber: "#e0a944",
    moss: "#7d7c42",
    mossDark: "#56603c",
    pine: "#465546",
    brass: "#c39a47",
    brassDark: "#8c6a2c",
    iron: "#3b3833",
    blue: "#5d7684",
    blueDark: "#3c5261",
    white: "#f3ecdc",
    red: "#a23b2a",
    bottleGreen: "#0f2e25",
    signboard: "#0b0d0c",
    signShade: "#5d1c14",
    mahogany: "#5a2f1c",
    mahoganyDark: "#2c160e",
    cloths: ["#22304a", "#3a3d42", "#4d4436", "#1f3a30", "#5b2a26", "#6b5c45"],
}

export const AUTUMN = ["#b0572b", "#cf9433", "#a8452a", "#c97c2e", "#8f7a35", "#d9a94a"]

const weather = (fog, top, sun, sunDir, sunSize, key, shade, density, mist, lit, stars, water, shop = 0) => ({
    shop,
    fog: new Color(fog),
    top: new Color(top),
    sun: new Color(sun),
    sunDir: new Vector3(...sunDir).normalize(),
    sunSize,
    key: new Color(...key),
    shade: new Color(...shade),
    density,
    mist,
    lit,
    stars,
    water: new Color(water),
})

// One entry per spread. `key`/`shade` multiply the pigments; the rest paints the air.
export const WEATHER = {
    cover: weather("#1c1410", "#120d0b", "#ffd9a0", [-0.3, 0.9, -0.55], 0.5, [1.08, 0.98, 0.82], [0.4, 0.38, 0.4], 0.02, 0, 0.9, 0, "#5f7379", 1),
    parliament: weather("#9dabaf", "#5b7080", "#f8dfb4", [0.17, 0.075, -1], 0.78, [1.0, 0.98, 0.92], [0.5, 0.58, 0.68], 0.07, 1, 0.84, 0, "#6b8189"),
    village: weather("#bdb9a4", "#8a9a99", "#ffe6b4", [-0.35, 0.12, -1], 0.85, [1.12, 1.05, 0.9], [0.6, 0.62, 0.66], 0.05, 0.9, 0.5, 0, "#7d9490"),
    guildhall: weather("#b39a78", "#7c7368", "#ffcf88", [0.4, 0.09, -1], 1, [1.12, 1.0, 0.82], [0.52, 0.5, 0.54], 0.052, 0.85, 0.88, 0, "#7c8274"),
    harbour: weather("#52687c", "#223246", "#e8a27c", [-0.2, 0.035, -1], 0.62, [0.84, 0.9, 1.0], [0.34, 0.43, 0.58], 0.052, 0.9, 0.85, 0.5, "#38526a"),
    posthouse: weather("#32455c", "#0f1828", "#e6e8dc", [0.12, 0.052, -1], 0.42, [0.72, 0.8, 0.96], [0.26, 0.34, 0.5], 0.05, 0.9, 1, 1, "#2a4058"),
}
