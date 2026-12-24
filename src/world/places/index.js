import { createParliament, ground as parliament } from "./parliament"
import { createVillage, ground as village } from "./village"
import { createGuildhall, ground as guildhall } from "./guildhall"
import { createHarbour, ground as harbour } from "./harbour"
import { createPosthouse, ground as posthouse } from "./posthouse"

// Spreads in reading order.
export const SPREADS = {
    parliament: { create: createParliament, ground: parliament },
    village: { create: createVillage, ground: village },
    guildhall: { create: createGuildhall, ground: guildhall },
    harbour: { create: createHarbour, ground: harbour },
    posthouse: { create: createPosthouse, ground: posthouse },
}
