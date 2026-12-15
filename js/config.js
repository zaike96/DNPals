// =====================================================================
//  DNPals settings: this is the only file you normally need to edit.
// =====================================================================

// Supabase project (Supabase → Connect). Both values are safe to be public.
// Leave them empty to run in DEMO MODE (data saved in your browser only).
// Tip: add ?demo to the address (e.g. http://localhost:5173/?demo) to try the demo anyway.
export const SUPABASE_URL = 'https://wcuqlyshxxviaefwuguw.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_Rwokoqiau9yirK3WE-w6cA_it5TPPxB';

export const SITE_NAME = 'DNPals';

// The server everyone plays on. With only one, the site never asks for it.
export const SERVERS = ['SEA [REEF]'];

// NSTG gear stages, from LOWEST to HIGHEST. Order matters: "Min NSTG" uses it.
export const NSTG = Array.from({ length: 14 }, (_, i) => `DLB${i + 1}`);

// Nests players can post. `size` = party size, filled in automatically.
export const NESTS = [
  { id: 'pfdn-light',   name: 'Paradox Frozen Dragon Nest', diff: 'Light',    size: 4 },
  { id: 'pfdn-normal',  name: 'Paradox Frozen Dragon Nest', diff: 'Normal',   size: 4 },
  { id: 'bone-normal',  name: 'Bone Dragon Nest',           diff: 'Normal',   size: 8 },
  { id: 'bone-hc',      name: 'Bone Dragon Nest',           diff: 'Hardcore', size: 8 },
  { id: 'bdnt-hc',      name: 'Black Dragon Nest Trial',    diff: 'Hardcore', size: 8 },
  { id: 'bdnt-normal',  name: 'Black Dragon Nest Trial',    diff: 'Normal',   size: 8 },
  { id: 'gold-normal',  name: 'Gold Dragon Nest',           diff: 'Normal',   size: 8 },
  { id: 'gold-hc',      name: 'Gold Dragon Nest',           diff: 'Hardcore', size: 8 },
  { id: 'rcr-ex',       name: 'Royal Castle Ruins',         diff: 'EX Nest',  size: 4 },
  { id: 'empress-zero',   name: 'Empress Dragon Nest',      diff: 'Zero',     size: 8 },
  { id: 'empress-normal', name: 'Empress Dragon Nest',      diff: 'Normal',   size: 8 },
];

// Party categories. A party can have several.
export const CATEGORIES = [
  { name: 'Clear Run',    color: '#45c46a', hint: 'Experienced party, aim to clear' },
  { name: 'EXP Required', color: '#ef6a5f', hint: 'Must already know the mechanics' },
  { name: 'Exploration',  color: '#5aa9ff', hint: 'Learning run, new players welcome' },
  { name: 'Swap Carry',   color: '#b98cf5', hint: 'Carry / swap arrangement' },
];

export const ROLES = [
  { name: 'Tank',   color: '#5aa9ff' },
  { name: 'Healer', color: '#45c46a' },
  { name: 'Buffer', color: '#f0b44c' },
  { name: 'DPS',    color: '#ef6a5f' },
];

// DN SEA classes (final jobs), grouped by base class. Names follow the official SEA patch notes.
// `roles` lists roles that job can fill (used by Quick Match); anything not listed is DPS.
export const CLASS_GROUPS = [
  { base: 'Warrior',   color: '#e8834a', jobs: ['Gladiator', 'Moonlord', 'Barbarian', 'Destroyer', 'Mystic Knight', 'Grand Master', 'Dark Avenger', 'Paradox Warrior'] },
  { base: 'Archer',    color: '#7cc85a', jobs: ['Sniper', 'Artillery', 'Tempest', 'Wind Walker', 'Silver Hunter'] },
  { base: 'Sorceress', color: '#b98cf5', jobs: ['Saleana', 'Elestra', 'Smasher', 'Majesty', 'Black Mara'] },
  { base: 'Cleric',    color: '#f2d16b', jobs: ['Guardian', 'Crusader', 'Saint', 'Inquisitor', 'Arch Heretic'] },
  { base: 'Academic',  color: '#4fc8dc', jobs: ['Shooting Star', 'Gear Master', 'Adept', 'Physician', 'Ray Mechanic'] },
  { base: 'Kali',      color: '#ee72ad', jobs: ['Dark Summoner', 'Soul Eater', 'Blade Dancer', 'Spirit Dancer', 'Oracle Elder'] },
  { base: 'Assassin',  color: '#8f97ff', jobs: ['Ripper', 'Raven', 'Light Fury', 'Abyss Walker', 'Bleed Phantom'] },
  { base: 'Lancea',    color: '#f06464', jobs: ['Flurry', 'Sting Breezer', 'Avalanche', 'Randgrid', 'Vena Plaga'] },
  { base: 'Machina',   color: '#a8b4c4', jobs: ['Defensio', 'Ruina', 'Impactor', 'Luster', 'Beastia Reina'] },
  { base: 'Vandar',    color: '#5bd8a6', jobs: ['Duelist', 'Trickster', 'Revenant', 'Maverick', 'Lux Ascendant'] },
  { base: 'Arta',      color: '#ffb36b', jobs: ['Ringmaster'] },
];
const JOB_ROLES = {
  Guardian: ['Tank', 'DPS'],
  Saint: ['Healer', 'Buffer'],
  Physician: ['Healer', 'Buffer'],
};

// ---- helpers (no need to edit) ----
// Every class, A to Z (this is the order of the class dropdown).
export const CLASSES = CLASS_GROUPS.flatMap((g) => g.jobs.map((name) => ({ name, base: g.base, color: g.color, roles: JOB_ROLES[name] || ['DPS'] })))
  .sort((a, b) => a.name.localeCompare(b.name));
export const classInfo = (name) => CLASSES.find((c) => c.name === name) || { name, base: '', color: '#9aa3b5', roles: ['DPS'] };
export const roleInfo = (name) => ROLES.find((r) => r.name === name) || { name, color: '#9aa3b5' };
export const categoryInfo = (name) => CATEGORIES.find((c) => c.name === name) || { name, color: '#9aa3b5' };
export const nestInfo = (id) => {
  const n = NESTS.find((x) => x.id === id);
  return n ? { ...n, label: `${n.name} ${n.diff}` } : { id, name: 'Other', diff: '', size: 4, label: 'Other' };
};
export const nstgLabel = (n) => (n ? NSTG[n - 1] || `#${n}` : '');

// Services marketplace categories.
export const SERVICE_KINDS = [
  { id: 'carry',      label: 'Carry',            icon: '🛡' },
  { id: 'swap-carry', label: 'Swap carry',       icon: '🔄' },
  { id: 'clear-help', label: 'Clear help',       icon: '⚔️' },
  { id: 'coaching',   label: 'Coaching',         icon: '📘' },
  { id: 'leveling',   label: 'Leveling',         icon: '⬆️' },
  { id: 'crafting',   label: 'Crafting / items', icon: '⚒️' },
  { id: 'other',      label: 'Other',            icon: '✨' },
];
export const serviceKind = (id) => SERVICE_KINDS.find((k) => k.id === id) || SERVICE_KINDS.at(-1);
