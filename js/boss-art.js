// Registry of bespoke boss drawings (each drawn by Codex from research on the
// real raid bosses; original pixel art, not copies of official sprites).
import * as A from './boss-art-a.js'; // frost (Hiver), bone (Ash Golem)
import * as B from './boss-art-b.js'; // black (Feder), gold (Corrupted Gold Dragon)
import * as C from './boss-art-c.js'; // rcr (Naxil), empress (nine-tailed fox)

export const ART = { ...A.ART_PART, ...B.ART_PART, ...C.ART_PART };
export const ART_PALETTES = { ...A.PALETTES, ...B.PALETTES, ...C.PALETTES };
