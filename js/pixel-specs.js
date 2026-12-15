// Specialization looks for the pixel characters (unlocked at Lv 5).
// SPECS: facts about each specialization (from public DN SEA sources, see RESEARCH).
// SPEC_STYLE: how each one is drawn (original designs, split over two files).
import { CLASS_GROUPS } from './config.js';
import { STYLE as STYLE_A } from './pixel-specs-a.js';
import { STYLE as STYLE_B } from './pixel-specs-b.js';

const SPIN_OFFS = ['Dark Avenger', 'Paradox Warrior', 'Silver Hunter', 'Black Mara', 'Arch Heretic', 'Ray Mechanic',
  'Oracle Elder', 'Bleed Phantom', 'Vena Plaga', 'Beastia Reina', 'Lux Ascendant'];

// Weapon, secondary weapon, element/theme and visual motifs per specialization.
const RESEARCH = {
  "Gladiator": {
    "weapon": "Greatsword",
    "secondary": "Gauntlet",
    "theme": "Physical sword combos",
    "motifs": "Sweeping blade arcs; rapid slashes; armored swordsman"
  },
  "Moonlord": {
    "weapon": "Greatsword",
    "secondary": "Gauntlet",
    "theme": "Ranged magical sword waves",
    "motifs": "Crescent slashes; luminous blades; sword beams"
  },
  "Barbarian": {
    "weapon": "Axe or hammer",
    "secondary": "Gauntlet",
    "theme": "Heavy physical attacks",
    "motifs": "Massive weapon; ground shockwaves; muscular silhouette"
  },
  "Destroyer": {
    "weapon": "Axe or hammer",
    "secondary": "Gauntlet",
    "theme": "Heavy blows and disruption",
    "motifs": "Oversized hammer; impact rings; ground slams"
  },
  "Mystic Knight": {
    "weapon": "Ego Sword",
    "secondary": "Gauntlet",
    "theme": "Demonic sword arts and dragon companion",
    "motifs": "Spectral sword; dragon; dark energy"
  },
  "Grand Master": {
    "weapon": "Ego Sword",
    "secondary": "Gauntlet",
    "theme": "Transcendent magic swordplay",
    "motifs": "Floating swords; sword rain; radiant energy"
  },
  "Dark Avenger": {
    "weapon": "Greatsword",
    "secondary": "Gauntlet",
    "theme": "Dark flames and transformation",
    "motifs": "Black-and-red flames; demonic armor; greatsword"
  },
  "Paradox Warrior": {
    "weapon": "Greatsword",
    "secondary": "Paradox secondary weapon; type unverified",
    "theme": "Physical pressure and wide-range swordplay",
    "motifs": "Greatsword; lunging slashes; broad impact arcs"
  },
  "Sniper": {
    "weapon": "Longbow or crossbow",
    "secondary": "Quiver",
    "theme": "Precision physical archery",
    "motifs": "Longbow silhouette; arrow volleys; aiming stance"
  },
  "Artillery": {
    "weapon": "Longbow or crossbow",
    "secondary": "Quiver",
    "theme": "Magical ranged archery",
    "motifs": "Glowing arrows; bow silhouette; magic bursts"
  },
  "Tempest": {
    "weapon": "Shortbow",
    "secondary": "Quiver",
    "theme": "Close-range acrobatics and kicks",
    "motifs": "Spinning kicks; wind trails; agile silhouette"
  },
  "Wind Walker": {
    "weapon": "Shortbow",
    "secondary": "Quiver",
    "theme": "Aerial martial arts and mobility",
    "motifs": "Airborne kicks; wind spirals; agile silhouette"
  },
  "Silver Hunter": {
    "weapon": "Crossbow",
    "secondary": "Quiver",
    "theme": "Light magic and aerial hunting",
    "motifs": "White hawk; silver wings; luminous arrows"
  },
  "Saleana": {
    "weapon": "Staff",
    "secondary": "Orb, grimoire or puppet",
    "theme": "Fire magic",
    "motifs": "Orange flames; meteors; fireballs"
  },
  "Elestra": {
    "weapon": "Staff",
    "secondary": "Orb, grimoire or puppet",
    "theme": "Ice magic",
    "motifs": "Blue ice; frost crystals; frozen fields"
  },
  "Smasher": {
    "weapon": "Staff",
    "secondary": "Orb, grimoire or puppet",
    "theme": "Force magic and lasers",
    "motifs": "Laser beams; glowing orbs; magical circles"
  },
  "Majesty": {
    "weapon": "Staff",
    "secondary": "Orb, grimoire or puppet",
    "theme": "Gravity and time magic",
    "motifs": "Dark orbs; gravity wells; distorted space"
  },
  "Black Mara": {
    "weapon": "Staff",
    "secondary": "Orb, grimoire or puppet",
    "theme": "Dark magic and transformation",
    "motifs": "Black-purple aura; demonic silhouette; dark spheres"
  },
  "Guardian": {
    "weapon": "Mace, flail or wand",
    "secondary": "Shield",
    "theme": "Defensive tanking",
    "motifs": "Large shield; protective barriers; armored silhouette"
  },
  "Crusader": {
    "weapon": "Mace, flail or wand",
    "secondary": "Shield",
    "theme": "Holy melee and lightning",
    "motifs": "Golden light; shield; radiant hammer strikes"
  },
  "Saint": {
    "weapon": "Mace, flail or wand",
    "secondary": "Shield",
    "theme": "Healing and holy support",
    "motifs": "Crosses; healing light; relics"
  },
  "Inquisitor": {
    "weapon": "Mace, flail or wand",
    "secondary": "Shield",
    "theme": "Lightning and holy offense",
    "motifs": "Lightning bolts; crosses; radiant relics"
  },
  "Arch Heretic": {
    "weapon": "Mace, flail or wand",
    "secondary": "Shield",
    "theme": "Dark power and corruption",
    "motifs": "Dark aura; corrupted holy imagery; shadow strikes"
  },
  "Shooting Star": {
    "weapon": "Cannon",
    "secondary": "Powerglove",
    "theme": "Artillery and explosives",
    "motifs": "Oversized cannon; shells; mechanical explosions"
  },
  "Gear Master": {
    "weapon": "Cannon",
    "secondary": "Powerglove",
    "theme": "Mechanical summons and turrets",
    "motifs": "Turrets; robots; gears"
  },
  "Adept": {
    "weapon": "Bubble blaster",
    "secondary": "Powerglove",
    "theme": "Fire and ice alchemy",
    "motifs": "Flasks; elemental splashes; bubbles"
  },
  "Physician": {
    "weapon": "Bubble blaster",
    "secondary": "Powerglove",
    "theme": "Poison alchemy and healing",
    "motifs": "Green poison; flasks; healing bubbles"
  },
  "Ray Mechanic": {
    "weapon": "Cannon",
    "secondary": "Powerglove",
    "theme": "Mechanical weapons and energy attacks",
    "motifs": "Machinery; beam effects; oversized weapon"
  },
  "Dark Summoner": {
    "weapon": "Fan",
    "secondary": "Orb",
    "theme": "Dark spirits and summons",
    "motifs": "Shadow hands; purple-black spirits; spectral silhouettes"
  },
  "Soul Eater": {
    "weapon": "Fan",
    "secondary": "Orb",
    "theme": "Souls, curses and debuffs",
    "motifs": "Ghostly souls; dark wisps; spiritual sigils"
  },
  "Blade Dancer": {
    "weapon": "Chakram",
    "secondary": "Orb",
    "theme": "Dancing blade attacks",
    "motifs": "Curved blades; spinning silhouette; sweeping arcs"
  },
  "Spirit Dancer": {
    "weapon": "Chakram",
    "secondary": "Orb",
    "theme": "Dance and summoned spirits",
    "motifs": "Spectral figures; flowing dance; spirit weapons"
  },
  "Oracle Elder": {
    "weapon": "Fan",
    "secondary": "Orb",
    "theme": "Oracle magic and spiritual support",
    "motifs": "Prophetic symbols; glowing sigils; spiritual aura"
  },
  "Ripper": {
    "weapon": "Scimitar or dagger",
    "secondary": "Crook",
    "theme": "Fire and close-range assassination",
    "motifs": "Flames; rapid slashes; ninja silhouette"
  },
  "Raven": {
    "weapon": "Scimitar or dagger",
    "secondary": "Crook",
    "theme": "Dark ranged assassination",
    "motifs": "Black feathers; shadow blades; shuriken"
  },
  "Light Fury": {
    "weapon": "Scimitar or dagger",
    "secondary": "Crook",
    "theme": "Light magic and healing",
    "motifs": "White-gold light; chakras; healing effects"
  },
  "Abyss Walker": {
    "weapon": "Scimitar or dagger",
    "secondary": "Crook",
    "theme": "Dark chakras and melee",
    "motifs": "Purple-black aura; shadow claws; chakra symbols"
  },
  "Bleed Phantom": {
    "weapon": "Scimitar or dagger",
    "secondary": "Crook",
    "theme": "Blood and phantom attacks",
    "motifs": "Red slashes; blood effects; spectral silhouette"
  },
  "Flurry": {
    "weapon": "Spear",
    "secondary": "Vambrace",
    "theme": "Rapid physical spear thrusts",
    "motifs": "Long spear; thrusting stance; sweeping arcs"
  },
  "Sting Breezer": {
    "weapon": "Spear",
    "secondary": "Vambrace",
    "theme": "Light-infused spear attacks",
    "motifs": "Luminous spears; radiant thrusts; angelic imagery"
  },
  "Avalanche": {
    "weapon": "Lance",
    "secondary": "Vambrace",
    "theme": "Ice and ranged lance attacks",
    "motifs": "Blue ice; blizzard effects; lance silhouette"
  },
  "Randgrid": {
    "weapon": "Lance",
    "secondary": "Vambrace",
    "theme": "Charging lance combat",
    "motifs": "Long lance; charging silhouette; impact bursts"
  },
  "Vena Plaga": {
    "weapon": "Spear or lance",
    "secondary": "Vambrace",
    "theme": "Feral thorn attacks",
    "motifs": "Thorns; spiraling strikes; feral silhouette"
  },
  "Defensio": {
    "weapon": "Knuckle Gear",
    "secondary": "Claw",
    "theme": "Defensive mechanical brawling",
    "motifs": "Giant mechanical arm; guard stance; rock fists"
  },
  "Ruina": {
    "weapon": "Knuckle Gear",
    "secondary": "Claw",
    "theme": "High-speed mechanical punches",
    "motifs": "Giant mechanical arm; rapid punches; impact bursts"
  },
  "Impactor": {
    "weapon": "Blaster",
    "secondary": "Claw",
    "theme": "Mechanical bombardment",
    "motifs": "Blaster; chains; explosive impacts"
  },
  "Luster": {
    "weapon": "Blaster",
    "secondary": "Claw",
    "theme": "Magical mechanical bombardment",
    "motifs": "Blaster; glowing projectiles; orbital bombardment"
  },
  "Beastia Reina": {
    "weapon": "Knuckle Gear",
    "secondary": "Claw",
    "theme": "Beast-powered brawling",
    "motifs": "Beast claws; feral strikes; mechanical arm"
  },
  "Duelist": {
    "weapon": "Battle Sword",
    "secondary": "Wristbow",
    "theme": "Agile sword dueling",
    "motifs": "Sword arcs; fast lunges; wristbow"
  },
  "Trickster": {
    "weapon": "Battle Sword",
    "secondary": "Wristbow",
    "theme": "Trickery and magical swordplay",
    "motifs": "Illusory attacks; sweeping sword arcs; wristbow"
  },
  "Revenant": {
    "weapon": "Broadsword",
    "secondary": "Wristbow",
    "theme": "Heavy sword combat",
    "motifs": "Broad blade; forceful slashes; armored silhouette"
  },
  "Maverick": {
    "weapon": "Broadsword",
    "secondary": "Wristbow",
    "theme": "Gun-like ranged attacks and swordplay",
    "motifs": "Wristbow shots; projectile bursts; broad blade"
  },
  "Lux Ascendant": {
    "weapon": "Battle Sword or Broadsword",
    "secondary": "Wristbow",
    "theme": "Light-element martial arts",
    "motifs": "White tiger; phoenix; celestial light"
  },
  "Ringmaster": {
    "weapon": "Twinkle Stick",
    "secondary": "Party Pack",
    "theme": "Performance magic and ice",
    "motifs": "Playing cards; juggling rings; stage show"
  }
};

export const SPECS = Object.fromEntries(CLASS_GROUPS.flatMap((g) => g.jobs.map((name) => [name, {
  base: g.base, kind: SPIN_OFFS.includes(name) ? 'spin-off' : 'regular', color: g.color,
  weapon: RESEARCH[name]?.weapon || '', secondary: RESEARCH[name]?.secondary || '',
  theme: RESEARCH[name]?.theme || '', motifs: RESEARCH[name]?.motifs || '',
}])));

// Each entry may define: pal (outfit color overrides), back, body, head, weapon (replaces base weapon), fx.
// Every drawer receives (ctx, k); see kit() in pixel.js for what k contains.
export const SPEC_STYLE = { ...STYLE_A, ...STYLE_B };
