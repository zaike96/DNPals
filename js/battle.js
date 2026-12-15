// Nest Clash battle screen: GSAP choreography (camera, dashes, hit-stop,
// knockback, squash) + pixel skill effects (js/skillfx.js) on the fx canvas.
import { html, raw, $, setHTML, toast } from './ui.js';
import { animateCharacter } from './pixel.js';
import { animateBoss, bossFor } from './bosses.js';
import { heroLook, hasHero, levelFor } from './hero.js';
import {
  STAGES, card, cardText, loadProgress, saveResult, isUnlocked, starsFor,
  createBattle, playCard, endTurn, canPlay, intentSummary, STATUS_ICON, STATUS_HELP, MAX_ENERGY, ENERGY_PER_TURN,
} from './duel.js';
import { createFx, PALETTES, shake as shakeEl, flash } from './vfx.js';
import { SPEC } from './cards.js';
import { SPEC_STYLE } from './pixel-specs.js';
import { drawEmblem } from './emblems.js';

// ---------------------------------------------------------------- libraries
// GSAP (free, MIT-style "no charge" licence) from the CDN the site already allows.
// If it cannot load, the battle still works with the canvas effects only.
let G = null;
const gsapReady = import('https://cdn.jsdelivr.net/npm/gsap@3.13.0/+esm')
  .then((m) => { G = m.gsap || m.default; return G; }).catch(() => null);
let SKILL = null;
const skillReady = import('./skillfx.js').then((m) => { SKILL = m; return m; }).catch(() => null);

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, calm() ? Math.min(ms, 60) : ms));
const within = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(r, ms))]);
const hash = (s) => [...String(s)].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);

// Tween helper: resolves when done, or force-finishes on a timer (hidden tab).
function to(el, vars) {
  if (!el || !G || calm()) return Promise.resolve();
  let tw;
  const done = new Promise((r) => { tw = G.to(el, { ...vars, onComplete: r }); });
  const ms = ((vars.duration ?? 0.5) + (vars.delay || 0)) * 1000 + 200;
  return within(done, ms).then(() => { if (tw && tw.progress() < 1) tw.progress(1); });
}
function fromTo(el, a, b) {
  if (!el || !G || calm()) return Promise.resolve();
  let tw;
  const done = new Promise((r) => { tw = G.fromTo(el, a, { ...b, onComplete: r }); });
  return within(done, ((b.duration ?? 0.5) + (b.delay || 0)) * 1000 + 200).then(() => { if (tw && tw.progress() < 1) tw.progress(1); });
}

// ---------------------------------------------------------------- cards
export function cardHtml(c, { uid = null, playable = true, locked = '' } = {}) {
  const tag = uid ? 'button' : 'div';
  return html`<${raw(tag)} class="duel-card type-${c.type} ${playable ? '' : 'unplayable'} ${locked ? 'locked' : ''}" ${uid ? raw(`data-card="${uid}" type="button"`) : ''} title="${c.flavor || ''}">
    <span class="dc-cost">${c.cost}</span>
    <span class="dc-icon" aria-hidden="true">${c.icon || '✨'}</span>
    <strong class="dc-name">${c.name}</strong>
    <span class="dc-type">${c.type}</span>
    <span class="dc-text">${cardText(c)}</span>
    ${locked ? html`<span class="dc-lock">🔒 ${locked}</span>` : ''}
  </${raw(tag)}>`;
}

// ---------------------------------------------------------------- attack styles
// Every class fights differently, and each card picks its own variation.
const CLASS_STYLE = {
  Warrior: { melee: true, fx: ['slash', 'cross_slash'], heavy: 'leap' },
  Vandar: { melee: true, fx: ['slash', 'cross_slash'], heavy: 'leap' },
  Lancea: { melee: true, fx: ['pierce', 'slash'], heavy: 'leap' },
  Assassin: { melee: true, fx: ['cross_slash', 'slash'], heavy: 'blink' },
  Cleric: { melee: true, fx: ['slash', 'holy_pillar'], heavy: 'smite' },
  Archer: { shots: ['arrow'], impact: 'pierce', heavy: 'volley' },
  Sorceress: { shots: ['fireball', 'magic_orb'], impact: 'explosion', heavy: 'storm' },
  Academic: { shots: ['cannon_shell', 'magic_orb'], impact: 'explosion', heavy: 'storm' },
  Machina: { shots: ['cannon_shell'], impact: 'explosion', heavy: 'storm' },
  Kali: { shots: ['dark_orb', 'magic_orb'], impact: 'shockwave', heavy: 'storm' },
  Arta: { shots: ['chakram'], impact: 'slash', heavy: 'volley' },
};
const STATUS_SPRITE = { burn: 'explosion', freeze: 'ice_shards', poison: 'poison_cloud', bleed: 'blood_splash' };
const STATUS_FX = { burn: 'fire', poison: 'poison', bleed: 'bleed', freeze: 'ice', weak: 'dark', vulnerable: 'bleed', strength: 'fire', regen: 'heal', thorns: 'steel' };
const pal4 = (name) => (PALETTES[name] ? [...PALETTES[name]].slice(0, 4).reverse() : undefined); // skillfx wants dark -> light

function heroStyle(c, base) {
  const cs = CLASS_STYLE[base] || CLASS_STYLE.Warrior;
  const h = hash(c.id);
  const dmg = c.effects.filter((e) => e.op === 'damage' || e.op === 'drain');
  const hits = dmg.reduce((n, e) => n + (e.hits || 1), 0);
  const total = dmg.reduce((n, e) => n + e.value * (e.hits || 1), 0);
  const st = c.effects.find((e) => e.op === 'status' && STATUS_SPRITE[e.status]);
  const heavy = c.cost >= 3 || total >= 18;
  let move;
  if (hits >= 2) move = cs.melee ? 'combo' : 'volley';
  else if (heavy) move = cs.heavy;
  else if (cs.melee) move = base === 'Cleric' && h % 2 ? 'smite' : 'dash';
  else move = 'shot';
  const impact = st ? STATUS_SPRITE[st.status]
    : c.effects.some((e) => e.op === 'drain') ? 'dark_orb'
      : cs.melee ? cs.fx[h % cs.fx.length] : cs.impact;
  return {
    move, hits, heavy, impact,
    shot: cs.shots ? cs.shots[h % cs.shots.length] : null,
    palette: st ? pal4(STATUS_FX[st.status]) : undefined,
    colors: PALETTES[st ? STATUS_FX[st.status] : ({ Sorceress: 'fire', Academic: 'fire', Kali: 'dark', Cleric: 'holy', Arta: 'holy', Machina: 'shield' }[base] || 'steel')],
    tilt: (h % 5) / 10 - 0.2,
  };
}
const ELEMENT_SLAM = { ice: 'frost_nova', bone: 'shockwave', dark: 'lightning', light: 'holy_pillar', crystal: 'ice_shards' };
function enemyStyle(move, element, isBoss) {
  const dmg = move.effects.filter((e) => e.op === 'damage' || e.op === 'drain');
  const hits = dmg.reduce((n, e) => n + (e.hits || 1), 0);
  const total = dmg.reduce((n, e) => n + e.value * (e.hits || 1), 0);
  const h = hash(move.name);
  if (!dmg.length) {
    if (move.effects.some((e) => e.op === 'block')) return { move: 'guard' };
    if (move.effects.some((e) => e.op === 'status' && e.target !== 'self' && ['weak', 'vulnerable', 'burn', 'poison', 'bleed', 'freeze'].includes(e.status))) return { move: 'hex' };
    return { move: 'roar' };
  }
  if (hits >= 2) return { move: 'rake', hits };
  if (total >= 12 && (isBoss || h % 2)) return { move: 'slam', slam: ELEMENT_SLAM[element] || 'shockwave' };
  return { move: /breath|blast|beam|ray|storm|blizzard|flare/i.test(move.name) || h % 2 ? 'breath' : 'claw' };
}

// Specializations: every spec has a signature move type used by its 3 signature
// cards, and tints all of the hero's effects in the spec's own colours.
const SIGNATURE = {
  Gladiator: 'phantom', Moonlord: 'wave', Barbarian: 'quake', Destroyer: 'nova', 'Mystic Knight': 'judgement', 'Grand Master': 'phantom', 'Dark Avenger': 'nova', 'Paradox Warrior': 'wave',
  Sniper: 'snipe', Artillery: 'rain', Tempest: 'phantom', 'Wind Walker': 'wave', 'Silver Hunter': 'rain',
  Saleana: 'meteor', Elestra: 'frost', Smasher: 'beam', Majesty: 'nova', 'Black Mara': 'nova',
  Guardian: 'judgement', Crusader: 'judgement', Saint: 'judgement', Inquisitor: 'thunder', 'Arch Heretic': 'nova',
  'Shooting Star': 'rain', 'Gear Master': 'beam', Adept: 'meteor', Physician: 'nova', 'Ray Mechanic': 'beam',
  'Dark Summoner': 'nova', 'Soul Eater': 'phantom', 'Blade Dancer': 'phantom', 'Spirit Dancer': 'rain', 'Oracle Elder': 'judgement',
  Ripper: 'phantom', Raven: 'phantom', 'Light Fury': 'judgement', 'Abyss Walker': 'nova', 'Bleed Phantom': 'phantom',
  Flurry: 'wave', 'Sting Breezer': 'rain', Avalanche: 'frost', Randgrid: 'beam', 'Vena Plaga': 'nova',
  Defensio: 'quake', Ruina: 'meteor', Impactor: 'quake', Luster: 'beam', 'Beastia Reina': 'phantom',
  Duelist: 'phantom', Trickster: 'wave', Revenant: 'nova', Maverick: 'rain', 'Lux Ascendant': 'judgement',
  Ringmaster: 'wave',
};
function specColours(spec) {
  const p = SPEC_STYLE[spec]?.pal;
  if (!p) return null;
  return { pal: [p.shade, p.base, p.light, p.trim], colors: ['#ffffff', p.trim, p.light, p.base] };
}

// ---------------------------------------------------------------- state
let battle = null;
let busy = false;
let heroStop = null;
let enemyStop = null;
let fx = null;
let shownHand = new Set();
let epoch = 0; // bumps on every new battle so stale async work can bail out
let S = {}; // element refs + context for the current battle

const heroInfo = (p) => ({ name: p.display_name, look: heroLook(p), base: p.avatar_base, spec: p.avatar_spec || null, level: levelFor(p.exp || 0) });

export function viewBattle({ view, me, myProfile, id, signInPanel }) {
  if (!me) return setHTML(view, signInPanel('Log in to play Nest Clash.'));
  if (!hasHero(myProfile)) { location.hash = '#/arena'; return; }
  const stage = STAGES.find((s) => s.id === id);
  if (!stage || !isUnlocked(stage, loadProgress())) { toast('That stage is locked.', 'error'); location.hash = '#/arena'; return; }
  leaveBattle();
  const my = ++epoch;
  const live = () => my === epoch;
  battle = createBattle({ hero: heroInfo(myProfile), stage });
  busy = true; // until the intro finishes
  shownHand = new Set();

  setHTML(view, html`
    <div class="duel-top">
      <a class="back" href="#/arena">← Adventure map</a>
      <span class="duel-stage">Chapter ${stage.chapter} · ${stage.tierLabel} · ${stage.nest}</span>
    </div>
    <section class="duel-scene element-${stage.element}" aria-label="Battle">
      <div class="duel-camera">
        <div class="duel-bg" aria-hidden="true"><i class="bg-far"></i><i class="bg-mid"></i><i class="bg-ground"></i></div>
        <div class="duel-side hero-side">
          <div class="duel-bars" id="hero-bars"></div>
          <div class="duel-sprite" id="hero-sprite"><i class="duel-shadow"></i><div class="duel-body"><canvas id="duel-hero" class="duel-hero-canvas" aria-hidden="true"></canvas></div><div class="fx-layer" id="fx-hero"></div></div>
          <div class="duel-name">${myProfile.display_name}</div>
        </div>
        <div class="duel-turn" id="duel-turn"></div>
        <div class="duel-side enemy-side">
          <div class="duel-intent" id="duel-intent" aria-live="polite"></div>
          <div class="duel-bars" id="enemy-bars"></div>
          <div class="duel-sprite" id="enemy-sprite"><i class="duel-shadow"></i><div class="duel-body"><canvas id="duel-enemy" class="duel-enemy-canvas" style="--scale:${stage.scale}" aria-hidden="true"></canvas></div><div class="fx-layer" id="fx-enemy"></div></div>
          <div class="duel-name">${stage.name}</div>
        </div>
      </div>
      <div class="cast-plate hero-cast" id="cast-hero" aria-live="polite"></div>
      <div class="cast-plate enemy-cast" id="cast-enemy"></div>
      <div class="duel-banner" id="duel-banner" aria-live="polite"></div>
      <div class="combo-count" id="combo"></div>
      <div class="cut-in" id="cut-in" aria-hidden="true"></div>
    </section>
    <section class="duel-hud panel">
      <div class="duel-energy" id="duel-energy" aria-label="Energy"></div>
      <div class="duel-hand" id="duel-hand" role="group" aria-label="Your hand"></div>
      <div class="duel-actions">
        <button class="btn btn-primary btn-lg" id="end-turn">End turn</button>
        <span class="muted small" id="duel-piles"></span>
      </div>
    </section>
    <p class="duel-log muted small" id="duel-log" aria-live="polite"></p>`);

  const heroCanvas = $('#duel-hero');
  const enemyCanvas = $('#duel-enemy');
  const look = heroLook(myProfile);
  const spec = myProfile.avatar_spec && SPEC[myProfile.avatar_spec] ? myProfile.avatar_spec : null;
  const sc = spec ? specColours(spec) : null;
  S = {
    stage, base: myProfile.avatar_base, element: stage.element, isBoss: stage.tier === 'boss',
    spec, specPal: sc?.pal, specColors: sc?.colors, signature: spec ? SIGNATURE[spec] || 'nova' : null,
    specCards: new Set(spec ? SPEC[spec].map((x) => x.id) : []),
    elemPal: bossFor(stage.nest).colors, // 4 tones dark -> light
    scene: $('.duel-scene'), camera: $('.duel-camera'),
    hero: { side: 'hero', sprite: $('#hero-sprite'), body: $('#hero-sprite .duel-body'), canvas: heroCanvas, shadow: $('#hero-sprite .duel-shadow'), dir: 1 },
    enemy: { side: 'enemy', sprite: $('#enemy-sprite'), body: $('#enemy-sprite .duel-body'), canvas: enemyCanvas, shadow: $('#enemy-sprite .duel-shadow'), dir: -1 },
    setHeroAnim(anim) { if (heroStop) heroStop(); heroStop = animateCharacter(heroCanvas, look, { anim, fps: anim === 'attack' ? 12 : 7 }); heroCanvas._stop = heroStop; },
    setEnemyAnim(anim) { if (enemyStop) enemyStop(); enemyStop = animateBoss(enemyCanvas, stage.nest, { anim, fps: anim === 'attack' ? 10 : 6 }); enemyCanvas._stop = enemyStop; },
  };
  S.setHeroAnim('idle');
  S.setEnemyAnim('idle');
  fx = createFx(S.camera);
  fx.setWeather(stage.element);
  skillReady.then((m) => { if (m && fx) fx.setSkillFx(m); });
  buildBars();

  $('#duel-hand').addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-card]');
    if (!btn || busy) return;
    const uid = Number(btn.dataset.card);
    if (!canPlay(battle, uid)) { toast('Not enough energy.', 'error'); nudge(btn); return; }
    busy = true;
    lockHand(true);
    const c = card(battle.hand.find((h) => h.uid === uid).id);
    await castCard(btn, c);
    if (!live()) return;
    shownHand.delete(uid);
    await play(playCard(battle, uid));
    if (live()) await afterAction();
  });
  $('#end-turn').addEventListener('click', async () => {
    if (busy || battle.phase !== 'player') return;
    busy = true;
    lockHand(true);
    $('#end-turn').disabled = true;
    await banner('Enemy turn', `Round ${battle.turn}`, 'foe');
    if (!live()) return;
    await play(endTurn(battle));
    if (!live()) return;
    $('#end-turn').disabled = false;
    if (battle.phase === 'player') await banner('Your turn', `Round ${battle.turn}`, 'ally');
    if (live()) await afterAction();
  });
  update();
  lockHand(true);
  intro(live);
}

async function intro(live) {
  await Promise.race([Promise.all([gsapReady, skillReady]), sleep(1500)]);
  if (!live() || !S.scene?.isConnected) return;
  if (G && !calm()) {
    G.set([S.hero.sprite, S.enemy.sprite], { opacity: 0 });
    G.fromTo(S.camera, { scale: 1.18, transformOrigin: '50% 70%' }, { scale: 1, duration: 1.1, ease: 'power2.out' });
    fromTo(S.hero.sprite, { x: -140, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, ease: 'power3.out' });
    await fromTo(S.enemy.sprite, { x: 160, opacity: 0 }, { x: 0, opacity: 1, duration: 0.8, ease: 'power3.out', delay: 0.15 });
    // landing: a dust shockwave at the dragon's feet plus a few kicked-up chips
    if (fx?.hasSprite('shockwave')) spriteAt('shockwave', S.enemy, { palette: S.elemPal, scale: fxScale() });
    fx?.burst(feet(S.enemy), PALETTES[S.element] || PALETTES.dark, { count: 18, speed: 160, up: true, gravity: 420, size: [2, 5], ring: false });
    shakeEl(S.scene, 8);
    breathe();
  }
  await banner('Fight!', 'Round 1', 'ally');
  if (!live()) return;
  busy = false;
  lockHand(false);
  dealHand();
}
function breathe() {
  if (!G || calm()) return;
  // idle breathing lives on the body; attacks squash the canvas inside it
  G.to(S.enemy.body, { scaleY: 1.035, scaleX: 0.985, transformOrigin: '50% 100%', duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  G.to(S.hero.body, { scaleY: 1.025, transformOrigin: '50% 100%', duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 });
}

async function afterAction() {
  busy = false;
  update();
  lockHand(false);
  dealHand();
  await finishIfOver();
}

// ---------------------------------------------------------------- geometry
const centre = (f, fy = 0.5) => fx.point(f.canvas, 0.5, fy);
const feet = (f) => fx.point(f.canvas, 0.5, 0.97);
const fxScale = () => (S.scene.clientWidth < 560 ? 2 : 3);
function spriteAt(name, f, opts = {}) {
  if (!fx?.hasSprite(name)) return Promise.resolve(false);
  const kind = fx.spriteKind(name);
  const sc = opts.scale || fxScale();
  let at = kind === 'ground' ? feet(f) : centre(f, f.side === 'hero' ? 0.55 : 0.5);
  if (kind === 'ground') at = { x: at.x, y: at.y - (SKILL?.FX_SIZE || 64) * sc / 2 + 4 };
  return fx.sprite(name, at, { scale: sc, ...opts });
}

// ---------------------------------------------------------------- choreography primitives
function hitStop(ms = 70) {
  if (calm()) return Promise.resolve();
  fx?.freeze(ms);
  if (G) { G.globalTimeline.pause(); setTimeout(() => G.globalTimeline.resume(), ms); }
  return sleep(ms);
}
function camera(f, zoom = 1.12, dur = 0.25) {
  if (!G || calm()) return Promise.resolve();
  const p = centre(f);
  const w = S.camera.offsetWidth, h = S.camera.offsetHeight;
  return to(S.camera, { scale: zoom, x: (w / 2 - p.x) * (zoom - 1) * 0.9, y: (h * 0.55 - p.y) * (zoom - 1), duration: dur, ease: 'power2.out' });
}
const cameraReset = (dur = 0.35) => to(S.camera, { scale: 1, x: 0, y: 0, duration: dur, ease: 'power2.inOut' });
function ghost(f) {
  if (calm()) return;
  const src = f.canvas;
  const g = document.createElement('canvas');
  g.width = src.width; g.height = src.height;
  g.getContext('2d').drawImage(src, 0, 0);
  g.className = `duel-ghost ${src.className}`;
  const x = G ? G.getProperty(f.sprite, 'x') : 0;
  const y = G ? G.getProperty(f.body, 'y') : 0;
  Object.assign(g.style, { left: `${f.sprite.offsetLeft + src.offsetLeft + x}px`, top: `${f.sprite.offsetTop + src.offsetTop + y}px`, width: `${src.offsetWidth}px`, height: `${src.offsetHeight}px` });
  f.sprite.parentElement.appendChild(g);
  if (G) G.to(g, { opacity: 0, duration: 0.35, onComplete: () => g.remove() }); else setTimeout(() => g.remove(), 300);
}
function trail(f, ms) {
  if (calm()) return () => {};
  const t = setInterval(() => ghost(f), 45);
  const stop = () => clearInterval(t);
  setTimeout(stop, ms);
  return stop;
}
function windup(f, power = 1) {
  return to(f.canvas, { scaleX: 1 - 0.12 * power, scaleY: 1 + 0.1 * power, x: -f.dir * 10 * power, transformOrigin: '50% 100%', duration: 0.14, ease: 'power2.out' });
}
const release = (f) => to(f.canvas, { scaleX: 1, scaleY: 1, x: 0, duration: 0.18, ease: 'back.out(3)' });
function gap(a, b) { return centre(b).x - centre(a).x; }
async function dashTo(f, foe, reach = 0.62, dur = 0.16) {
  const stop = trail(f, dur * 1000 + 40);
  await to(f.sprite, { x: gap(f, foe) * reach, duration: dur, ease: 'power3.in' });
  stop();
}
const dashHome = (f, dur = 0.3) => to(f.sprite, { x: 0, duration: dur, ease: 'power2.out' });
async function leap(f, foe) {
  const stop = trail(f, 520);
  to(f.shadow, { scale: 0.5, opacity: 0.4, duration: 0.25, yoyo: true, repeat: 1 });
  to(f.sprite, { x: gap(f, foe) * 0.6, duration: 0.45, ease: 'power1.inOut' });
  await to(f.body, { y: -90, duration: 0.24, ease: 'power2.out' });
  await to(f.body, { y: 0, duration: 0.16, ease: 'power3.in' });
  stop();
}
function knockback(f, power) {
  if (!G || calm()) return;
  const p = Math.min(1.6, 0.5 + power / 14);
  G.fromTo(f.body, { x: -f.dir * 0 + (f.side === 'enemy' ? 22 : -22) * p, rotation: (f.side === 'enemy' ? 7 : -7) * p }, { x: 0, rotation: 0, duration: 0.45, ease: 'back.out(2.5)' });
  G.fromTo(f.canvas, { scaleX: 1 + 0.16 * p, scaleY: 1 - 0.14 * p }, { scaleX: 1, scaleY: 1, duration: 0.35, ease: 'elastic.out(1, 0.4)', transformOrigin: '50% 100%' });
}

// Floating numbers (GSAP pop if available, CSS fallback).
function floatText(side, text, kind) {
  const layer = $(`#fx-${side}`);
  if (!layer) return;
  const el = document.createElement('span');
  el.className = `fx fx-${kind}`;
  el.textContent = text;
  layer.appendChild(el);
  if (G && !calm()) {
    el.classList.add('gsap');
    const dx = Math.random() * 60 - 30;
    const big = /crit/.test(kind);
    G.timeline({ onComplete: () => el.remove() })
      .fromTo(el, { x: dx, y: 10, scale: 0.2, opacity: 0, rotation: big ? -12 : 0 }, { y: -18, scale: big ? 1.6 : 1.2, opacity: 1, rotation: 0, duration: 0.18, ease: 'back.out(3)' })
      .to(el, { scale: 1, duration: 0.12 })
      .to(el, { y: -70, opacity: 0, duration: 0.7, ease: 'power1.in', delay: 0.25 });
  } else {
    el.style.setProperty('--dx', `${Math.round(Math.random() * 40 - 20)}px`);
    setTimeout(() => el.remove(), 1100);
  }
}
function castPlate(side, icon, name, kind = '') {
  const el = $(`#cast-${side}`);
  if (!el) return;
  setHTML(el, html`<span class="cp-icon">${icon}</span><span class="cp-name">${name}</span>`);
  el.className = `cast-plate ${side}-cast show cp-${kind}`;
  if (G && !calm()) G.fromTo(el, { y: -16, scale: 0.7, opacity: 0 }, { y: 0, scale: 1, opacity: 1, duration: 0.25, ease: 'back.out(2.5)' });
  clearTimeout(el._t);
  el._t = setTimeout(() => { if (G && !calm()) G.to(el, { opacity: 0, y: -10, duration: 0.25 }); else el.classList.remove('show'); }, 1200);
}
// Big centre announcement: a ribbon with a small label over a large title.
// (Classes are prefixed bn- so they never collide with site-wide styles.)
async function banner(title, sub, tone = 'ally') {
  const el = $('#duel-banner');
  if (!el) return;
  setHTML(el, html`<div class="bn-ribbon">${sub ? html`<span class="bn-sub">${sub}</span>` : ''}<strong class="bn-title">${title}</strong></div>`);
  el.className = `duel-banner bn-${tone} show`;
  const rib = el.firstElementChild;
  if (G && !calm()) {
    G.set(el, { opacity: 1 });
    await fromTo(rib, { scaleX: 0, opacity: 0 }, { scaleX: 1, opacity: 1, duration: 0.22, ease: 'power3.out' });
    G.fromTo(rib.querySelector('.bn-title'), { scale: 1.8, opacity: 0, letterSpacing: '0.5em' }, { scale: 1, opacity: 1, letterSpacing: '0.08em', duration: 0.3, ease: 'back.out(2)' });
    await sleep(700);
    await to(rib, { scaleY: 0, opacity: 0, duration: 0.18, ease: 'power2.in' });
  } else await sleep(700);
  el.className = 'duel-banner';
}
let comboN = 0;
function combo(n) {
  const el = $('#combo');
  if (!el) return;
  comboN = n;
  if (n < 2) { el.className = 'combo-count'; return; }
  setHTML(el, html`<strong>${n}</strong><span>hits</span>`);
  el.className = 'combo-count show';
  if (G && !calm()) G.fromTo(el, { scale: 1.6, rotation: -8 }, { scale: 1, rotation: 0, duration: 0.25, ease: 'back.out(3)' });
}

// ---------------------------------------------------------------- hand UI
function lockHand(on) { $('#duel-hand')?.classList.toggle('locked', on); }
function nudge(el) { if (G && !calm()) G.fromTo(el, { x: -8 }, { x: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)' }); }
function dealHand() {
  const hand = $('#duel-hand');
  if (!hand) return;
  const fresh = [...hand.querySelectorAll('[data-card]')].filter((el) => !shownHand.has(Number(el.dataset.card)));
  fresh.forEach((el) => shownHand.add(Number(el.dataset.card)));
  if (!fresh.length || !G || calm()) return;
  G.fromTo(fresh, { x: -160, y: 60, rotation: -25, opacity: 0, scale: 0.6 }, { x: 0, y: 0, rotation: 0, opacity: 1, scale: 1, duration: 0.45, ease: 'back.out(1.6)', stagger: 0.08, clearProps: 'transform' });
}
// The played card pops up big over the arena (like a cast), then flies at its target.
async function castCard(btn, c) {
  const from = btn.getBoundingClientRect();
  btn.classList.add('played');
  if (!G || calm()) return;
  const ghost = btn.cloneNode(true);
  ghost.classList.remove('played', 'unplayable');
  ghost.classList.add('cast-ghost');
  Object.assign(ghost.style, { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` });
  document.body.appendChild(ghost);
  const sc = S.scene.getBoundingClientRect();
  const target = (c.type === 'attack' ? S.enemy : S.hero).canvas.getBoundingClientRect();
  const cx = sc.left + sc.width / 2 - (from.left + from.width / 2);
  const cy = sc.top + sc.height * 0.35 - (from.top + from.height / 2);
  const tx = target.left + target.width / 2 - (from.left + from.width / 2);
  const ty = target.top + target.height / 2 - (from.top + from.height / 2);
  const tl = G.timeline();
  tl.to(ghost, { x: cx, y: cy, scale: 1.25, rotation: 0, duration: 0.22, ease: 'power3.out' })
    .to(ghost, { boxShadow: '0 0 40px rgba(255,209,106,.9)', duration: 0.12 })
    .to(ghost, { x: tx, y: ty, scale: 0.25, rotation: c.type === 'attack' ? 20 : -20, opacity: 0, duration: 0.22, ease: 'power3.in' });
  await within(tl.then ? new Promise((r) => tl.eventCallback('onComplete', r)) : sleep(560), 900);
  ghost.remove();
}

// ---------------------------------------------------------------- event playback
// Events are grouped into actions: a 'play' plus everything it caused.
async function play(events) {
  let i = 0;
  while (i < events.length) {
    if (!fx || !S.scene?.isConnected) return;
    const ev = events[i];
    if (ev.type === 'play') {
      let j = i + 1;
      while (j < events.length && events[j].type !== 'play' && !(events[j].type === 'hit' && events[j].status)) j++;
      // statuses ticking at end/start of turn are not part of the action
      const group = events.slice(i + 1, j);
      if (ev.who === 'hero') await heroAction(ev, group); else await enemyAction(ev, group);
      i = j;
    } else { await simple(ev); i++; }
  }
  combo(0);
  S.setHeroAnim('idle');
  S.setEnemyAnim('idle');
}

async function heroAction(ev, group) {
  const c = ev.card;
  const st = heroStyle(c, S.base);
  const H = S.hero, E = S.enemy;
  if (S.specPal && !st.palette) { st.palette = S.specPal; st.colors = S.specColors; } // spec colours
  if (S.specCards.has(c.id)) return signatureAction(ev, group, st);
  castPlate('hero', c.icon || '✨', c.name, c.type);
  if (!ev.attack) {
    // skills and powers: a hop and an aura
    S.setHeroAnim('attack');
    to(H.body, { y: -16, duration: 0.14, yoyo: true, repeat: 1, ease: 'power2.out' });
    await sleep(120);
    for (const g of group) await simple(g, st);
    await sleep(80);
    return;
  }
  const directHits = group.filter((g) => g.type === 'hit' && g.target === 'enemy' && !g.thorns);
  let n = 0;
  const strike = async (g) => {
    n++;
    if (st.hits >= 2) combo(n);
    if (st.move === 'combo') {
      // blink between angles for each hit
      ghost(H);
      if (G && !calm()) G.set(H.sprite, { x: gap(H, E) * (n % 2 ? 0.66 : 0.52) });
      S.setHeroAnim('attack');
      await sleep(40);
    } else if (st.move === 'volley') {
      S.setHeroAnim('attack');
      await fx.projectile(centre(H, 0.45), centre(E), st.colors, { sprite: st.shot, palette: st.palette, arc: 30 + n * 14, duration: 0.3, scale: 2 });
    }
    await impact(E, g, st, n);
  };

  // approach
  S.setHeroAnim('attack');
  if (st.move === 'dash' || st.move === 'combo') {
    await windup(H);
    release(H);
    camera(E, 1.1, 0.2);
    await dashTo(H, E, st.move === 'combo' ? 0.55 : 0.62);
  } else if (st.move === 'leap') {
    await windup(H, 1.4);
    release(H);
    camera(E, 1.15, 0.35);
    await leap(H, E);
  } else if (st.move === 'blink') {
    await windup(H, 0.8);
    ghost(H);
    if (G && !calm()) { G.set(H.sprite, { opacity: 0 }); await sleep(120); G.set(H.sprite, { x: gap(H, E) * 0.75, opacity: 1 }); }
    camera(E, 1.15, 0.2);
  } else if (st.move === 'smite') {
    to(H.body, { y: -20, duration: 0.2, yoyo: true, repeat: 1 });
    camera(E, 1.08, 0.3);
    await sleep(160);
  } else if (st.move === 'storm') {
    await windup(H, 1.2);
    release(H);
    S.scene.classList.add('dim');
    camera(E, 1.12, 0.4);
    fx.rise(centre(H), st.colors, 24);
    await sleep(220);
  } else if (st.move === 'shot') {
    await windup(H, 0.7);
    release(H);
    await fx.projectile(centre(H, 0.45), centre(E), st.colors, { sprite: st.shot, palette: st.palette, arc: st.shot === 'arrow' ? 36 : 14, duration: st.shot === 'cannon_shell' ? 0.32 : 0.38, scale: fxScale() - 1 || 1 });
  } else if (st.move === 'volley') {
    await windup(H, 0.6);
    release(H);
  }

  // resolve the hits (and anything else the card did) in order
  for (const g of group) {
    if (directHits.includes(g)) await strike(g);
    else await simple(g, st);
  }

  // recover
  S.scene.classList.remove('dim');
  cameraReset();
  if (st.move !== 'shot' && st.move !== 'volley' && st.move !== 'storm' && st.move !== 'smite') await dashHome(H);
}

async function impact(f, g, st, n = 1) {
  const sprite = st.sigSprite ? st.sigSprite : st.move === 'smite' ? 'holy_pillar'
    : st.move === 'storm' ? (n % 2 ? 'lightning' : st.impact)
      : st.move === 'leap' ? 'shockwave' : st.impact;
  const hit = g.amount > 0;
  if (hit) {
    spriteAt(sprite, f, { palette: st.palette, flip: f.side === 'hero', rotate: st.move === 'combo' || st.move === 'phantom' ? (n % 2 ? 0.5 : -0.5) : st.tilt, scale: st.sigScale });
    if (st.move === 'leap' && st.impact !== 'shockwave') spriteAt(st.impact, f, { palette: st.palette });
    if (!fx.hasSprite(sprite)) { if (f.side === 'enemy' && CLASS_STYLE[S.base]?.melee) fx.slash(centre(f), st.colors, st.tilt + 0.6); }
    fx.burst(centre(f), st.colors, { count: Math.min(44, 12 + g.amount * 1.3), speed: 170 + g.amount * 7 });
    flash(f.canvas);
    knockback(f, g.amount);
    floatText(f.side, `-${g.amount}`, g.amount >= 15 ? 'dmg fx-crit' : 'dmg');
    shakeEl(S.scene, 4 + g.amount / 2.5);
    updateBars();
    await hitStop(g.amount >= 15 ? 110 : 60);
  }
  if (g.blocked) { floatText(f.side, `🛡 ${g.blocked}`, 'block'); fx.burst(centre(f), PALETTES.shield, { count: 10, speed: 140, gravity: 200, ring: false }); spriteAt('shield_dome', f, { scale: 2 }); updateBars(); }
  await sleep(st.move === 'combo' || st.move === 'volley' || st.move === 'phantom' ? 110 : 200);
}

// ---------------------------------------------------------------- specialization signatures
async function cutIn(c) {
  const el = $('#cut-in');
  if (!el) return;
  const pal = S.specPal || ['#2a2140', '#6e4fb0', '#c79bff', '#fff'];
  setHTML(el, html`<div class="ci-band" style="--c1:${pal[0]};--c2:${pal[1]};--c3:${pal[2]}">
    <canvas class="ci-portrait"></canvas>
    <div class="ci-text"><span class="ci-spec"><canvas class="ci-emblem"></canvas>${S.spec} · Signature</span><strong class="ci-name">${c.icon || '✨'} ${c.name}</strong></div>
  </div>`);
  const por = el.querySelector('.ci-portrait');
  por.width = S.hero.canvas.width; por.height = S.hero.canvas.height;
  por.getContext('2d').drawImage(S.hero.canvas, 0, 0);
  try { drawEmblem(el.querySelector('.ci-emblem'), S.spec); } catch { /* emblem optional */ }
  el.classList.add('show');
  const band = el.firstElementChild;
  if (G && !calm()) {
    await fromTo(band, { xPercent: -110, skewX: -14 }, { xPercent: 0, skewX: -14, duration: 0.26, ease: 'power4.out' });
    G.fromTo(por, { x: -60, scale: 1.3 }, { x: 0, scale: 1, duration: 0.4, ease: 'power3.out' });
    G.fromTo(el.querySelector('.ci-text'), { x: 80, opacity: 0 }, { x: 0, opacity: 1, duration: 0.3, ease: 'power3.out' });
    await sleep(650);
    await to(band, { xPercent: 110, duration: 0.2, ease: 'power3.in' });
  } else await sleep(700);
  el.classList.remove('show');
  setHTML(el, '');
}

async function signatureAction(ev, group, st) {
  const c = ev.card;
  const H = S.hero, E = S.enemy;
  const arch = S.signature;
  const pal = S.specPal, colors = S.specColors || st.colors;
  castPlate('hero', c.icon || '✨', c.name, 'signature');
  S.scene.classList.add('dim', 'signature');
  await cutIn(c);
  // charge up: spec-coloured aura and rising sparks
  S.setHeroAnim('attack');
  camera(H, 1.12, 0.25);
  spriteAt('buff_up', H, { palette: pal, scale: fxScale() });
  fx.rise(centre(H), colors, 30);
  to(H.canvas, { scaleX: 1.1, scaleY: 0.92, transformOrigin: '50% 100%', duration: 0.18, yoyo: true, repeat: 1 });
  await sleep(380);

  if (!ev.attack) {
    // signature skill: the big version of a support move
    spriteAt(group.some((g) => g.type === 'heal') ? 'heal_glow' : group.some((g) => g.type === 'block') ? 'shield_dome' : 'holy_pillar', H, { palette: pal, scale: fxScale() });
    fx.burst(centre(H), colors, { count: 40, speed: 220, up: true });
    for (const g of group) await simple(g, st);
    cameraReset();
    S.scene.classList.remove('dim', 'signature');
    return;
  }

  const sig = { ...st, palette: pal, colors, move: arch, sigScale: fxScale() + (arch === 'meteor' || arch === 'nova' ? 1 : 0) };
  const directHits = group.filter((g) => g.type === 'hit' && g.target === 'enemy' && !g.thorns);
  const sky = (dx = 0) => ({ x: centre(E).x + dx, y: -40 });
  const shot = st.shot || (CLASS_STYLE[S.base]?.melee ? 'magic_orb' : 'magic_orb');

  // approach
  camera(E, 1.15, 0.3);
  if (arch === 'quake') await leap(H, E);
  else if (arch === 'phantom') { ghost(H); if (G && !calm()) G.set(H.sprite, { opacity: 0 }); await sleep(120); if (G) G.set(H.sprite, { opacity: 1 }); }
  else { await windup(H, 1.3); release(H); }

  let n = 0;
  for (const g of group) {
    if (!directHits.includes(g)) { await simple(g, sig); continue; }
    n++;
    if (directHits.length > 1) combo(n);
    S.setHeroAnim('attack');
    if (arch === 'wave') {
      await fx.projectile(centre(H, 0.45), centre(E), colors, { sprite: CLASS_STYLE[S.base]?.melee ? 'slash' : shot, palette: pal, arc: 0, duration: 0.26, scale: fxScale() });
      sig.sigSprite = 'cross_slash';
    } else if (arch === 'rain') {
      const drops = [];
      for (let k = 0; k < 5; k++) { drops.push(fx.projectile(sky((Math.random() - 0.5) * 220), { x: centre(E).x + (Math.random() - 0.5) * 50, y: centre(E).y }, colors, { sprite: shot === 'arrow' ? 'arrow' : shot, palette: pal, arc: 0, duration: 0.32, scale: 2 })); await sleep(55); }
      await Promise.all(drops);
      sig.sigSprite = 'explosion';
    } else if (arch === 'meteor') {
      await fx.projectile({ x: centre(E).x - 280, y: -80 }, centre(E), colors, { sprite: S.base === 'Machina' ? 'cannon_shell' : 'fireball', palette: pal, arc: 0, duration: 0.5, scale: fxScale() + 1 });
      spriteAt('shockwave', E, { palette: pal, scale: fxScale() });
      sig.sigSprite = 'explosion';
    } else if (arch === 'quake') {
      spriteAt('shockwave', E, { palette: pal, scale: fxScale() });
      sig.sigSprite = n % 2 ? 'frost_nova' : 'explosion';
    } else if (arch === 'phantom') {
      ghost(H);
      const behind = n % 2 === 0;
      if (G && !calm()) { G.set(H.sprite, { x: gap(H, E) * (behind ? 1.0 : 0.6) + (behind ? 60 : 0) }); G.set(H.canvas, { scaleX: behind ? -1 : 1 }); }
      await sleep(60);
      sig.sigSprite = 'cross_slash';
    } else if (arch === 'nova') {
      await spriteAt('dark_orb', E, { palette: pal, scale: fxScale() + 1 });
      sig.sigSprite = 'explosion';
    } else if (arch === 'judgement') {
      spriteAt('holy_pillar', E, { palette: pal, scale: fxScale() });
      await sleep(160);
      sig.sigSprite = 'lightning';
    } else if (arch === 'thunder') {
      spriteAt('lightning', { ...E, canvas: E.canvas }, { palette: pal, scale: fxScale() });
      await sleep(120);
      sig.sigSprite = 'lightning';
    } else if (arch === 'frost') {
      spriteAt('frost_nova', E, { palette: pal, scale: fxScale() });
      await sleep(150);
      sig.sigSprite = 'ice_shards';
    } else if (arch === 'beam') {
      const bolts = [];
      for (let k = 0; k < 6; k++) { bolts.push(fx.projectile(centre(H, 0.45), centre(E), colors, { sprite: shot, palette: pal, arc: 0, duration: 0.16, scale: 2 })); await sleep(45); }
      await Promise.all(bolts);
      sig.sigSprite = 'explosion';
    } else if (arch === 'snipe') {
      S.scene.classList.add('flashbang');
      await fx.projectile(centre(H, 0.45), centre(E), colors, { sprite: 'arrow', palette: pal, arc: 0, duration: 0.14, scale: fxScale() });
      S.scene.classList.remove('flashbang');
      sig.sigSprite = 'pierce';
    }
    await impact(E, g, sig, n);
    fx.burst(centre(E), colors, { count: 30, speed: 280 });
  }

  // finale
  shakeEl(S.scene, 12);
  await sleep(150);
  if (G && !calm()) G.set(H.canvas, { scaleX: 1 });
  S.scene.classList.remove('dim', 'signature');
  cameraReset();
  if (arch === 'quake' || arch === 'phantom') await dashHome(H);
}

async function enemyAction(ev, group) {
  const m = ev.move;
  const H = S.hero, E = S.enemy;
  const st = enemyStyle(m, S.element, S.isBoss);
  const pal = S.elemPal;
  const colors = PALETTES[S.element] || PALETTES.dark;
  castPlate('enemy', m.icon, m.name, 'enemy');
  S.setEnemyAnim('attack');
  const hits = group.filter((g) => g.type === 'hit' && g.target === 'hero' && !g.thorns);
  const est = { palette: pal, colors, move: st.move, impact: st.move === 'breath' ? 'explosion' : 'claw', tilt: 0 };

  if (st.move === 'guard' || st.move === 'roar' || st.move === 'hex') {
    to(E.canvas, { scaleY: 1.12, scaleX: 0.94, transformOrigin: '50% 100%', duration: 0.18, yoyo: true, repeat: 1 });
    if (st.move === 'roar') { shakeEl(S.scene, 7); fx.burst(centre(E), colors, { count: 30, speed: 230, up: true }); }
    if (st.move === 'hex') await fx.projectile(centre(E, 0.4), centre(H), colors, { sprite: 'dark_orb', palette: pal, arc: 20, duration: 0.4, scale: 2 });
    await sleep(200);
    for (const g of group) await simple(g, est);
    return;
  }

  if (st.move === 'breath') {
    await windup(E, 1);
    release(E);
    camera(H, 1.08, 0.25);
    to(E.sprite, { x: -24, duration: 0.15, yoyo: true, repeat: 1 });
    const mouth = fx.point(E.canvas, 0.22, 0.42);
    const hp = centre(H);
    // a stream of three breath cones rolling from the mouth to the hero, over a particle jet
    const jet = fx.projectile(mouth, hp, colors, { arc: 6, size: 16, duration: 0.42 });
    if (fx.hasSprite('breath')) {
      const scl = fxScale();
      const ang = Math.atan2(-(hp.y - mouth.y), -(hp.x - mouth.x));
      for (const t of [0.3, 0.55, 0.8]) {
        fx.sprite('breath', { x: mouth.x + (hp.x - mouth.x) * t, y: mouth.y + (hp.y - mouth.y) * t }, { palette: pal, scale: scl, flip: true, rotate: ang });
        await sleep(90);
      }
    }
    await jet;
  } else if (st.move === 'slam') {
    await windup(E, 1.5);
    release(E);
    camera(H, 1.1, 0.35);
    to(E.shadow, { scale: 0.6, duration: 0.25, yoyo: true, repeat: 1 });
    await to(E.body, { y: -70, duration: 0.25, ease: 'power2.out' });
    await to(E.body, { y: 0, duration: 0.14, ease: 'power3.in' });
    shakeEl(S.scene, 14);
    spriteAt('shockwave', E, { palette: pal, scale: 2 });
    est.impact = st.slam;
  } else {
    // claw / rake: lunge in
    await windup(E, 1);
    release(E);
    camera(H, 1.1, 0.2);
    await dashTo(E, H, 0.45, 0.18);
  }

  let n = 0;
  for (const g of group) {
    if (hits.includes(g)) {
      n++;
      if (st.move === 'rake') { combo(n); ghost(E); S.setEnemyAnim('attack'); }
      await impact(H, g, est, n);
    } else await simple(g, est);
  }
  cameraReset();
  if (st.move === 'claw' || st.move === 'rake') await dashHome(E);
}

// Non-attack events (blocks, heals, statuses, ticks, draws).
async function simple(ev, st = {}) {
  const sideOf = (t) => (t === 'hero' ? S.hero : S.enemy);
  if (ev.type === 'hit') {
    const f = sideOf(ev.target);
    if (ev.amount > 0) {
      const sp = ev.status ? STATUS_SPRITE[ev.status] : null;
      const pal = ev.status ? PALETTES[STATUS_FX[ev.status]] : PALETTES.steel;
      if (sp) spriteAt(sp, f, { scale: 2, palette: pal4(STATUS_FX[ev.status]) });
      fx.burst(centre(f), pal, { count: 14, speed: 130, ring: false });
      flash(f.canvas);
      knockback(f, 3);
      floatText(f.side, `-${ev.amount}`, ev.status ? `dot fx-${ev.status}` : 'dmg');
      shakeEl(S.scene, 3);
    }
    if (ev.blocked) floatText(f.side, `🛡 ${ev.blocked}`, 'block');
    updateBars();
    await sleep(ev.status ? 280 : 220);
  } else if (ev.type === 'block') {
    const f = sideOf(ev.target);
    floatText(f.side, `+${ev.amount} 🛡`, 'block');
    if (fx.hasSprite('shield_dome')) spriteAt('shield_dome', f, { scale: 2, palette: f.side === 'enemy' ? S.elemPal : undefined });
    else fx.burst(centre(f), PALETTES.shield, { count: 12, speed: 110, gravity: 0, life: 0.5 });
    updateBars();
    await sleep(300);
  } else if (ev.type === 'heal') {
    const f = sideOf(ev.target);
    if (ev.amount) {
      floatText(f.side, `+${ev.amount}`, 'heal');
      spriteAt('heal_glow', f, { scale: 2 });
      fx.rise(centre(f), PALETTES.heal, 18);
    }
    updateBars();
    await sleep(240);
  } else if (ev.type === 'status') {
    const f = sideOf(ev.target);
    const buff = ['strength', 'regen', 'thorns'].includes(ev.status);
    const pal = ev.status === 'cleanse' ? PALETTES.holy : PALETTES[STATUS_FX[ev.status]] || PALETTES.dark;
    floatText(f.side, ev.status === 'cleanse' ? '✨ Cleansed' : `${STATUS_ICON[ev.status] || '✨'} ${ev.status}`, 'status');
    if (buff) spriteAt('buff_up', f, { scale: 2, palette: pal4(STATUS_FX[ev.status]) });
    else if (ev.status === 'cleanse') spriteAt('holy_pillar', f, { scale: 2 });
    else if (ev.status === 'freeze') spriteAt('ice_shards', f, { scale: 2 });
    fx.burst(centre(f), pal, { count: 12, speed: 120, gravity: -60, life: 0.6, ring: false });
    updateBars();
    await sleep(220);
  } else if (ev.type === 'energy') {
    floatText('hero', `+${ev.amount} ⚡`, 'block');
    spriteAt('buff_up', S.hero, { scale: 2, palette: pal4('shield') });
    updateHud();
    await sleep(180);
  } else if (ev.type === 'frozen') {
    const f = sideOf(ev.target);
    floatText(f.side, '❄️ Frozen!', 'status');
    spriteAt('frost_nova', f, { scale: 2 });
    fx.burst(centre(f), PALETTES.ice, { count: 24, speed: 140, gravity: 120 });
    await sleep(380);
  } else if (ev.type === 'enrage') {
    floatText('enemy', '😡 Enraged!', 'dmg fx-crit');
    camera(S.enemy, 1.15, 0.25);
    S.scene.classList.add('enraged');
    to(S.enemy.canvas, { scaleX: 1.12, scaleY: 1.12, transformOrigin: '50% 100%', duration: 0.2, yoyo: true, repeat: 3 });
    spriteAt('buff_up', S.enemy, { palette: pal4('fire') });
    fx.burst(centre(S.enemy), PALETTES.fire, { count: 46, speed: 270, up: true });
    shakeEl(S.scene, 12);
    await sleep(650);
    cameraReset();
  } else if (ev.type === 'shuffle') {
    const piles = $('#duel-piles');
    if (piles && G && !calm()) G.fromTo(piles, { scale: 1.3, color: '#ffd16a' }, { scale: 1, color: '', duration: 0.5 });
    floatText('hero', '♻️ Deck shuffled', 'status');
  }
  // 'draw' events are shown by the hand dealing animation
}

// ---------------------------------------------------------------- HUD
function buildBars() {
  for (const side of ['hero', 'enemy']) {
    setHTML($(`#${side}-bars`), html`<div class="hp-bar" role="progressbar" aria-label="HP"><b class="lag"></b><i></i><span></span></div><div class="duel-status"></div>`);
  }
  updateBars(true);
}
function updateBars(instant = false) {
  const b = battle;
  if (!b) return;
  for (const side of ['hero', 'enemy']) {
    const f = b[side];
    const root = $(`#${side}-bars`);
    if (!root) continue;
    const pct = Math.max(0, Math.round((f.hp / f.max) * 100));
    const bar = root.querySelector('.hp-bar');
    const fill = bar.querySelector('i');
    const lag = bar.querySelector('.lag');
    const prev = Number(bar.dataset.pct ?? pct);
    bar.dataset.pct = pct;
    bar.classList.toggle('low', pct <= 30);
    bar.setAttribute('aria-valuenow', f.hp);
    bar.setAttribute('aria-valuemax', f.max);
    fill.style.width = `${pct}%`;
    if (pct < prev && !instant) { lag.style.transitionDelay = '.35s'; } else lag.style.transitionDelay = '0s';
    lag.style.width = `${pct}%`;
    if (pct < prev && G && !calm()) G.fromTo(bar, { x: -4 }, { x: 0, duration: 0.3, ease: 'elastic.out(1,0.3)' });
    bar.querySelector('span').textContent = `${f.hp} / ${f.max}`;
    setHTML(root.querySelector('.duel-status'), html`${f.block ? html`<span class="st block" title="Block: absorbs damage">🛡 ${f.block}</span>` : ''}${Object.entries(f.st).map(([k, v]) => html`<span class="st" title="${k}: ${STATUS_HELP[k] || ''}">${STATUS_ICON[k] || '✨'} ${v}</span>`)}`);
  }
}
function updateHud() {
  const b = battle;
  setHTML($('#duel-energy'), html`<span class="energy-orb ${b.energy >= MAX_ENERGY ? 'full' : ''}">${b.energy}</span><span class="muted small">/ ${MAX_ENERGY} · +${ENERGY_PER_TURN} per round</span>`);
}
function update() {
  const b = battle;
  if (!b || !$('#hero-bars')) return;
  updateBars();
  updateHud();
  setHTML($('#duel-turn'), html`<span>Round ${b.turn}</span>`);
  const intent = $('#duel-intent');
  const was = intent.dataset.name;
  setHTML(intent, b.phase === 'player' ? html`<span class="intent-label">Next move</span>${intentSummary(b.intent).map((p) => html`<span class="intent ${p.kind}">${p.icon} ${p.text}</span>`)}<span class="intent-name">${b.intent.name}</span>` : '');
  intent.dataset.name = b.intent?.name || '';
  if (was !== intent.dataset.name && G && !calm()) G.fromTo(intent, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2.5)' });
  setHTML($('#duel-hand'), b.hand.map((inst) => cardHtml(card(inst.id), { uid: inst.uid, playable: canPlay(b, inst.uid) })));
  // cards already shown should not re-deal; new ones start hidden until dealt
  if (G && !calm()) $$hand().forEach((el) => { if (!shownHand.has(Number(el.dataset.card))) el.style.opacity = '0'; });
  setHTML($('#duel-piles'), html`🂠 ${b.draw.length} draw · ♻️ ${b.discard.length} used`);
  setHTML($('#duel-log'), b.log.slice(0, 2).join(' · '));
}
const $$hand = () => [...document.querySelectorAll('#duel-hand [data-card]')];

// ---------------------------------------------------------------- end of battle
async function finishIfOver() {
  const b = battle;
  if (b.phase !== 'won' && b.phase !== 'lost') return;
  const won = b.phase === 'won';
  const stage = S.stage;
  const loser = won ? S.enemy : S.hero;
  busy = true;
  lockHand(true);
  if (G && !calm()) {
    camera(loser, 1.2, 0.5);
    G.globalTimeline.timeScale(0.5);
    for (let k = 0; k < 3; k++) { flash(loser.canvas); await sleep(120); }
    G.globalTimeline.timeScale(1);
    G.killTweensOf(loser.canvas);
    if (won) {
      fx?.burst(centre(loser), PALETTES[stage.element] || PALETTES.dark, { count: 70, speed: 320 });
      spriteAt('explosion', loser);
      shakeEl(S.scene, 14);
      await to(loser.sprite, { y: 30, opacity: 0, rotation: 8, filter: 'grayscale(1) brightness(1.6)', duration: 0.8, ease: 'power2.in' });
      fx?.confetti();
    } else {
      await to(loser.body, { rotation: -80, y: 20, opacity: 0.35, filter: 'grayscale(1)', duration: 0.7, ease: 'power2.in', transformOrigin: '50% 100%' });
    }
    cameraReset(0.6);
  } else {
    loser.sprite.classList.add('fallen');
    if (won) fx?.confetti();
  }
  if (won) await banner('Victory!', stage.name, 'gold'); else await banner('Defeated', stage.name, 'foe');
  const stars = won ? starsFor(b.hero.hp, b.hero.max) : 0;
  if (won) saveResult(stage.id, stars);
  const next = STAGES[stage.index + 1];
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop duel-result';
  setHTML(modal, html`<div class="modal" role="dialog" aria-modal="true">
    <h2>${won ? '🏆 Victory!' : '💀 Defeated'}</h2>
    ${won ? html`<p class="result-stars" aria-label="${stars} stars">${[0, 1, 2].map((k) => html`<span class="${k < stars ? 'on' : ''}">${k < stars ? '★' : '☆'}</span>`)}</p>
      <p class="muted">${stage.name} defeated in ${b.turn} rounds with ${b.hero.hp} HP left.${stars < 3 ? ' Finish with 60%+ HP for 3 stars.' : ''}</p>`
    : html`<p class="muted">${stage.name} won this time. Level up your hero with party clears to unlock stronger cards, or try a different play.</p>`}
    <div class="btn-row result-actions">
      ${won && next ? html`<a class="btn btn-primary" href="#/arena/battle/${next.id}" data-close>Next: ${next.name}</a>` : ''}
      <a class="btn ${won && next ? '' : 'btn-primary'}" href="#/arena/battle/${stage.id}" data-close data-retry>${won ? 'Replay' : 'Try again'}</a>
      <a class="btn btn-ghost" href="#/arena" data-close>Adventure map</a>
    </div></div>`);
  if (!S.scene?.isConnected) return;
  document.body.appendChild(modal);
  if (G && !calm()) {
    G.fromTo(modal.querySelector('.modal'), { scale: 0.7, y: 30, opacity: 0 }, { scale: 1, y: 0, opacity: 1, duration: 0.4, ease: 'back.out(2)' });
    G.fromTo(modal.querySelectorAll('.result-stars .on'), { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.45, ease: 'back.out(3)', stagger: 0.18, delay: 0.25 });
  }
  modal.addEventListener('click', (e) => {
    const a = e.target.closest('[data-close]');
    if (!a) return;
    modal.remove();
    if (a.hasAttribute('data-retry') && location.hash === `#/arena/battle/${stage.id}`) { e.preventDefault(); window.dispatchEvent(new HashChangeEvent('hashchange')); }
  });
}

export function leaveBattle() {
  epoch++;
  if (heroStop) heroStop();
  if (enemyStop) enemyStop();
  heroStop = enemyStop = null;
  if (G) { G.globalTimeline.timeScale(1); G.globalTimeline.resume(); if (S.scene) G.killTweensOf([S.camera, S.hero?.canvas, S.enemy?.canvas, S.hero?.sprite, S.enemy?.sprite, S.hero?.body, S.enemy?.body]); }
  if (fx) { fx.destroy(); fx = null; }
  S = {};
  document.querySelectorAll('.duel-result, .cast-ghost, .duel-ghost').forEach((m) => m.remove());
}
