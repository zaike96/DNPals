// Nest Clash: solo 1v1 turn-based card duel (PvE adventure, Axie-style chapters).
// Pure game logic: no DOM. The battle screen in arena.js renders the state and
// plays the returned events as animations.
import { SHARED, BASE, SPEC } from './cards.js';
import { NESTS } from './config.js';
import { bossFor } from './bosses.js';

export const HAND_SIZE = 5;   // the hand is refilled to this many cards each turn
export const MAX_HAND = 10;   // draw cards can push the hand above 5, up to this
export const ENERGY_PER_TURN = 3;  // gained every round, on top of unspent energy
export const MAX_ENERGY = 10;     // energy cap
export const START_ENERGY = 3;

// ------------------------------------------------------------------ cards
const ALL = new Map();
[...SHARED, ...Object.values(BASE).flat(), ...Object.values(SPEC).flat()].forEach((c) => ALL.set(c.id, c));
export const card = (id) => ALL.get(id);

// The hero's deck comes from progression: base class cards unlock by hero level,
// and the chosen specialization (Lv 5+) adds its signature cards.
export function deckFor({ base, spec, level }) {
  const ids = [
    ...SHARED.map((c) => c.id),
    ...(BASE[base] || []).filter((c) => (c.unlock || 1) <= level).map((c) => c.id),
    ...(level >= 5 && spec ? (SPEC[spec] || []).map((c) => c.id) : []),
  ];
  // Pad small early decks with basic Strikes and Guards so draws stay smooth.
  const pad = SHARED.slice(0, 2).map((c) => c.id); // basic attack + basic guard
  for (let i = 0; ids.length < 10; i++) ids.push(pad[i % 2]);
  return ids.filter((id) => ALL.has(id));
}
export function lockedCards({ base, spec, level }) {
  return [
    ...(BASE[base] || []).filter((c) => (c.unlock || 1) > level),
    ...(spec && level < 5 ? SPEC[spec] || [] : []),
  ];
}

// Plain-language card text, generated from the effects.
const STATUS_TEXT = {
  burn: 'Burn', poison: 'Poison', bleed: 'Bleed', freeze: 'Freeze', weak: 'Weak', vulnerable: 'Vulnerable',
  strength: 'Strength', regen: 'Regen', thorns: 'Thorns',
};
export const STATUS_HELP = {
  burn: 'Takes damage at the end of its turn (shrinks by 1 each turn).',
  poison: 'Takes damage at the start of its turn (shrinks by 1 each turn).',
  bleed: 'Takes damage each time it attacks (shrinks by 1).',
  freeze: 'Skips its next action.',
  weak: 'Deals 25% less damage.',
  vulnerable: 'Takes 50% more damage.',
  strength: 'Deals extra damage on every hit.',
  regen: 'Heals at the start of its turn (shrinks by 1 each turn).',
  thorns: 'Deals damage back when attacked.',
};
export const STATUS_ICON = { burn: '🔥', poison: '☠️', bleed: '🩸', freeze: '❄️', weak: '🥀', vulnerable: '🎯', strength: '💪', regen: '💚', thorns: '🌵' };
export function cardText(c) {
  return (c.effects || []).map((e) => {
    switch (e.op) {
      case 'damage': return `Deal ${e.value} damage${(e.hits || 1) > 1 ? ` ${e.hits} times` : ''}.`;
      case 'drain': return `Deal ${e.value} damage and heal half of it.`;
      case 'block': return `Gain ${e.value} Block.`;
      case 'heal': return `Heal ${e.value}.`;
      case 'draw': return `Draw ${e.value} card${e.value > 1 ? 's' : ''}.`;
      case 'energy': return `Gain ${e.value} energy.`;
      case 'cleanse': return 'Remove your negative effects.';
      case 'status': return `${e.target === 'self' ? 'Gain' : 'Apply'} ${e.value} ${STATUS_TEXT[e.status] || e.status}.`;
      default: return '';
    }
  }).join(' ') + (c.type === 'power' ? ' (Lasts all battle.)' : '');
}

// ------------------------------------------------------------------ adventure (chapters = nests)
const ELEMENT_MOVES = {
  ice: [
    { name: 'Ice Breath', icon: '❄️', effects: [{ op: 'damage', value: 9 }] },
    { name: 'Frost Armor', icon: '🧊', effects: [{ op: 'block', value: 8 }, { op: 'damage', value: 4 }] },
    { name: 'Blizzard', icon: '🌨️', effects: [{ op: 'damage', value: 4, hits: 3 }] },
    { name: 'Freezing Gaze', icon: '👁️', effects: [{ op: 'status', status: 'freeze', value: 1, target: 'hero' }, { op: 'damage', value: 5 }] },
  ],
  bone: [
    { name: 'Bone Crush', icon: '🦴', effects: [{ op: 'damage', value: 10 }] },
    { name: 'Rattle Guard', icon: '🛡️', effects: [{ op: 'block', value: 10 }] },
    { name: 'Soul Drain', icon: '👻', effects: [{ op: 'drain', value: 8 }] },
    { name: 'Grave Curse', icon: '💀', effects: [{ op: 'status', status: 'weak', value: 2, target: 'hero' }, { op: 'damage', value: 6 }] },
  ],
  dark: [
    { name: 'Shadow Claw', icon: '🌑', effects: [{ op: 'damage', value: 5, hits: 2 }] },
    { name: 'Violet Smoke', icon: '💨', effects: [{ op: 'status', status: 'vulnerable', value: 2, target: 'hero' }, { op: 'block', value: 6 }] },
    { name: 'Dark Flame', icon: '🔥', effects: [{ op: 'status', status: 'burn', value: 4, target: 'hero' }, { op: 'damage', value: 4 }] },
    { name: 'Rage', icon: '😡', effects: [{ op: 'status', status: 'strength', value: 2, target: 'self' }, { op: 'damage', value: 6 }] },
  ],
  light: [
    { name: 'Radiant Shield', icon: '✨', effects: [{ op: 'block', value: 12 }] },
    { name: 'Blinding Flash', icon: '💫', effects: [{ op: 'status', status: 'weak', value: 2, target: 'hero' }, { op: 'damage', value: 6 }] },
    { name: 'Sun Crown', icon: '👑', effects: [{ op: 'status', status: 'regen', value: 4, target: 'self' }, { op: 'damage', value: 5 }] },
    { name: 'Solar Beam', icon: '☀️', effects: [{ op: 'damage', value: 15 }] },
  ],
  crystal: [
    { name: 'Crystal Shards', icon: '💎', effects: [{ op: 'damage', value: 3, hits: 4 }] },
    { name: 'Facet Guard', icon: '🔷', effects: [{ op: 'block', value: 9 }, { op: 'status', status: 'thorns', value: 2, target: 'self' }] },
    { name: 'Barbed Tail', icon: '🦂', effects: [{ op: 'damage', value: 6 }, { op: 'status', status: 'bleed', value: 3, target: 'hero' }] },
    { name: 'Prism Breath', icon: '🌈', effects: [{ op: 'damage', value: 13 }] },
  ],
};
const TIERS = [
  { key: 'hatchling', label: 'Hatchling', hp: 40, mult: 0.8, moves: 2, scale: 0.6 },
  { key: 'elite', label: 'Elite', hp: 68, mult: 1, moves: 3, scale: 0.8 },
  { key: 'boss', label: 'Boss', hp: 96, mult: 1.1, moves: 4, scale: 1 },
];
// Chapter order, easiest to hardest.
const CHAPTER_NESTS = ['Paradox Frozen Dragon Nest', 'Bone Dragon Nest', 'Black Dragon Nest Trial', 'Gold Dragon Nest', 'Royal Castle Ruins'];

export const STAGES = CHAPTER_NESTS.flatMap((nestName, c) => {
  const boss = bossFor(nestName);
  const moves = ELEMENT_MOVES[boss.element] || ELEMENT_MOVES.ice;
  return TIERS.map((t, i) => ({
    id: `c${c + 1}-${t.key}`,
    index: c * 3 + i,
    chapter: c + 1,
    nest: nestName,
    tier: t.key,
    tierLabel: t.label,
    name: t.key === 'boss' ? boss.name : t.key === 'elite' ? `${boss.name}'s Guardian` : `${boss.name} Hatchling`,
    title: boss.title,
    element: boss.element,
    hp: Math.round(t.hp * (1 + 0.24 * c)),
    mult: t.mult * (1 + 0.13 * c),
    moves: moves.slice(0, t.moves),
    scale: t.scale,
    enrage: t.key === 'boss',
  }));
});
export const CHAPTERS = CHAPTER_NESTS.map((nest, c) => ({ chapter: c + 1, nest, label: NESTS.find((n) => n.name === nest) ? nest : nest, stages: STAGES.filter((s) => s.chapter === c + 1) }));

// Local progress (phase 1). Ranked PvP later moves progress to the server.
const PROGRESS_KEY = 'dnpals-arena-v1';
export function loadProgress() {
  try { return JSON.parse(localStorage.getItem(PROGRESS_KEY)) || { stars: {} }; } catch { return { stars: {} }; }
}
export function saveResult(stageId, stars) {
  const p = loadProgress();
  p.stars[stageId] = Math.max(p.stars[stageId] || 0, stars);
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  return p;
}
export const isUnlocked = (stage, progress) => stage.index === 0 || (progress.stars[STAGES[stage.index - 1].id] || 0) > 0;
export const starsFor = (hp, max) => (hp / max >= 0.6 ? 3 : hp / max >= 0.3 ? 2 : 1);

// ------------------------------------------------------------------ battle engine
function rng(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const shuffle = (arr, rand) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const fighter = (name, hp) => ({ name, hp, max: hp, block: 0, st: {} });

export function createBattle({ hero, stage, seed = Date.now() }) {
  const rand = rng(seed);
  const maxHp = 60 + 4 * hero.level;
  let uid = 0;
  const b = {
    stage, turn: 0, phase: 'player', energy: 0, rand,
    hero: { ...fighter(hero.name, maxHp), look: hero.look },
    enemy: { ...fighter(stage.name, stage.hp), moveIndex: 0, enraged: false },
    draw: shuffle(deckFor(hero).map((id) => ({ uid: ++uid, id })), rand), hand: [], discard: [], powers: [],
    log: [],
  };
  pickIntent(b);
  startPlayerTurn(b, []);
  return b;
}

function pickIntent(b) {
  const moves = b.stage.moves;
  // Bosses mostly follow their pattern but sometimes surprise you.
  const i = b.stage.enrage && b.rand() < 0.25 ? Math.floor(b.rand() * moves.length) : b.enemy.moveIndex % moves.length;
  b.enemy.moveIndex++;
  b.intent = scaleMove(moves[i], b.stage.mult);
}
function scaleMove(m, mult) {
  return { ...m, effects: m.effects.map((e) => (['damage', 'drain', 'block'].includes(e.op) ? { ...e, value: Math.max(1, Math.round(e.value * mult)) } : e)) };
}
export function intentSummary(intent) {
  const parts = [];
  intent.effects.forEach((e) => {
    if (e.op === 'damage') parts.push({ icon: '⚔️', text: `${e.value}${(e.hits || 1) > 1 ? `×${e.hits}` : ''}`, kind: 'attack' });
    else if (e.op === 'drain') parts.push({ icon: '🩸', text: `${e.value}`, kind: 'attack' });
    else if (e.op === 'block') parts.push({ icon: '🛡️', text: `${e.value}`, kind: 'block' });
    else if (e.op === 'status') parts.push({ icon: STATUS_ICON[e.status] || '✨', text: `${e.value}`, kind: e.target === 'self' ? 'buff' : 'debuff' });
  });
  return parts;
}

function drawCards(b, n, ev) {
  for (let k = 0; k < n; k++) {
    if (b.hand.length >= MAX_HAND) return;
    // Used cards only return at the start of a new round (see refillHand),
    // so mid-turn draws stop when the draw pile is empty.
    if (!b.draw.length) return;
    const inst = b.draw.pop();
    b.hand.push(inst);
    ev.push({ type: 'draw', uid: inst.uid });
  }
}

// New round: unplayed cards stay in hand; every other card (draw pile + used
// cards) is shuffled together and the hand is refilled from it.
function refillHand(b, ev) {
  if (b.discard.length) {
    b.draw = shuffle([...b.draw, ...b.discard], b.rand);
    b.discard = [];
    ev.push({ type: 'shuffle' });
  }
  drawCards(b, HAND_SIZE - b.hand.length, ev);
}

// Damage with strength / weak / vulnerable / block / thorns.
function hit(b, src, tgt, base, ev, who) {
  let amt = base + (src.st.strength || 0);
  if (src.st.weak) amt = Math.floor(amt * 0.75);
  if (tgt.st.vulnerable) amt = Math.floor(amt * 1.5);
  amt = Math.max(0, amt);
  const blocked = Math.min(tgt.block, amt);
  tgt.block -= blocked;
  tgt.hp = Math.max(0, tgt.hp - (amt - blocked));
  ev.push({ type: 'hit', target: who === 'hero' ? 'enemy' : 'hero', amount: amt - blocked, blocked });
  if (tgt.st.thorns && amt > 0) {
    src.hp = Math.max(0, src.hp - tgt.st.thorns);
    ev.push({ type: 'hit', target: who, amount: tgt.st.thorns, blocked: 0, thorns: true });
  }
  return amt - blocked;
}

function applyEffects(b, effects, who, ev) {
  const me = who === 'hero' ? b.hero : b.enemy;
  const foe = who === 'hero' ? b.enemy : b.hero;
  const foeKey = who === 'hero' ? 'enemy' : 'hero';
  for (const e of effects) {
    if (foe.hp <= 0 || me.hp <= 0) break;
    switch (e.op) {
      case 'damage': for (let h = 0; h < (e.hits || 1) && foe.hp > 0; h++) hit(b, me, foe, e.value, ev, who); break;
      case 'drain': { const dealt = hit(b, me, foe, e.value, ev, who); const heal = Math.floor(dealt / 2); if (heal) { me.hp = Math.min(me.max, me.hp + heal); ev.push({ type: 'heal', target: who, amount: heal }); } break; }
      case 'block': me.block += e.value; ev.push({ type: 'block', target: who, amount: e.value }); break;
      case 'heal': { const before = me.hp; me.hp = Math.min(me.max, me.hp + e.value); ev.push({ type: 'heal', target: who, amount: me.hp - before }); break; }
      case 'draw': if (who === 'hero') drawCards(b, e.value, ev); break;
      case 'energy': if (who === 'hero') { b.energy = Math.min(MAX_ENERGY, b.energy + e.value); ev.push({ type: 'energy', target: who, amount: e.value }); } break;
      case 'cleanse': ['burn', 'poison', 'bleed', 'freeze', 'weak', 'vulnerable'].forEach((s) => delete me.st[s]); ev.push({ type: 'status', target: who, status: 'cleanse' }); break;
      case 'status': {
        const tgt = e.target === 'self' ? me : foe;
        const key = e.target === 'self' ? who : foeKey;
        tgt.st[e.status] = e.status === 'freeze' ? 1 : (tgt.st[e.status] || 0) + e.value;
        ev.push({ type: 'status', target: key, status: e.status, amount: e.value });
        break;
      }
      default: break;
    }
  }
}

// Start/end of turn status ticks for one fighter.
function tickStart(f, key, ev) {
  if (f.st.poison) { f.hp = Math.max(0, f.hp - f.st.poison); ev.push({ type: 'hit', target: key, amount: f.st.poison, blocked: 0, status: 'poison' }); f.st.poison--; }
  if (f.st.regen) { const before = f.hp; f.hp = Math.min(f.max, f.hp + f.st.regen); ev.push({ type: 'heal', target: key, amount: f.hp - before }); f.st.regen--; }
}
function tickEnd(f, key, ev) {
  if (f.st.burn) { f.hp = Math.max(0, f.hp - f.st.burn); ev.push({ type: 'hit', target: key, amount: f.st.burn, blocked: 0, status: 'burn' }); f.st.burn--; }
  ['weak', 'vulnerable'].forEach((s) => { if (f.st[s]) f.st[s]--; });
  Object.keys(f.st).forEach((s) => { if (!f.st[s]) delete f.st[s]; });
}
function bleedOnAttack(f, key, effects, ev) {
  if (f.st.bleed && effects.some((e) => e.op === 'damage' || e.op === 'drain')) {
    f.hp = Math.max(0, f.hp - f.st.bleed);
    ev.push({ type: 'hit', target: key, amount: f.st.bleed, blocked: 0, status: 'bleed' });
    f.st.bleed--;
  }
}
function checkEnd(b) {
  if (b.enemy.hp <= 0) b.phase = 'won';
  else if (b.hero.hp <= 0) b.phase = 'lost';
  return b.phase === 'won' || b.phase === 'lost';
}

function startPlayerTurn(b, ev) {
  b.turn++;
  b.hero.block = 0;
  tickStart(b.hero, 'hero', ev);
  // Unspent energy carries over: +3 each round (+1 if frozen), up to 10.
  b.energy = Math.min(MAX_ENERGY, b.energy + (b.hero.st.freeze ? 1 : ENERGY_PER_TURN));
  if (b.hero.st.freeze) { ev.push({ type: 'frozen', target: 'hero' }); delete b.hero.st.freeze; }
  if (!checkEnd(b)) { b.phase = 'player'; refillHand(b, ev); }
}

export function canPlay(b, uid) {
  const c = b.hand.find((x) => x.uid === uid);
  return !!c && b.phase === 'player' && card(c.id).cost <= b.energy;
}

// Play a card from hand. Returns animation events.
export function playCard(b, uid) {
  const ev = [];
  if (!canPlay(b, uid)) return ev;
  const inst = b.hand.find((x) => x.uid === uid);
  const c = card(inst.id);
  b.energy -= c.cost;
  b.hand = b.hand.filter((x) => x.uid !== uid);
  ev.push({ type: 'play', who: 'hero', card: c, attack: c.type === 'attack' || c.effects.some((e) => e.op === 'damage' || e.op === 'drain') });
  bleedOnAttack(b.hero, 'hero', c.effects, ev);
  applyEffects(b, c.effects, 'hero', ev);
  if (c.type === 'power') b.powers.push(inst); else b.discard.push(inst);
  b.log.unshift(`You used ${c.name}.`);
  checkEnd(b);
  return ev;
}

// End the turn: the enemy acts, then a new player turn starts. Returns events.
export function endTurn(b) {
  const ev = [];
  if (b.phase !== 'player') return ev;
  // Unplayed cards stay in hand for next round.
  tickEnd(b.hero, 'hero', ev);
  if (checkEnd(b)) return ev;
  b.phase = 'enemy';
  const e = b.enemy;
  e.block = 0;
  tickStart(e, 'enemy', ev);
  if (checkEnd(b)) return ev;
  if (b.stage.enrage && !e.enraged && e.hp <= e.max / 2) {
    e.enraged = true;
    e.st.strength = (e.st.strength || 0) + 3;
    ev.push({ type: 'enrage', target: 'enemy' });
    b.log.unshift(`${e.name} is enraged!`);
  }
  if (e.st.freeze) {
    delete e.st.freeze;
    ev.push({ type: 'frozen', target: 'enemy' });
    b.log.unshift(`${e.name} is frozen and skips its turn.`);
  } else {
    ev.push({ type: 'play', who: 'enemy', move: b.intent, attack: b.intent.effects.some((x) => x.op === 'damage' || x.op === 'drain') });
    bleedOnAttack(e, 'enemy', b.intent.effects, ev);
    applyEffects(b, b.intent.effects, 'enemy', ev);
    b.log.unshift(`${e.name} used ${b.intent.name}.`);
  }
  tickEnd(e, 'enemy', ev);
  if (checkEnd(b)) return ev;
  pickIntent(b);
  startPlayerTurn(b, ev);
  return ev;
}
