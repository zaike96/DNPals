// Battle effects for Nest Clash: a lightweight pixel-particle layer plus DOM
// tweens (Web Animations API). No libraries, CSP-safe, honours reduced motion.
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
// Gameplay must never wait on rendering: if frames stop (tab hidden, slow
// device) every awaited effect still settles on a timer.
const within = (promise, ms) => Promise.race([promise, new Promise((r) => setTimeout(r, ms))]);

export const PALETTES = {
  fire: ['#fff3b0', '#ffb347', '#ff6b35', '#d63a1f'],
  ice: ['#ffffff', '#c9f4ff', '#7fd8f5', '#3fa7d6'],
  poison: ['#e6ffb3', '#9cff7a', '#4fc94f', '#2a7d3a'],
  bleed: ['#ffd1d1', '#ff5d7a', '#d62246', '#7a0f24'],
  holy: ['#fffbe0', '#ffe48a', '#ffc94d', '#e6a51f'],
  heal: ['#eaffef', '#9dffc0', '#3fdc84', '#1f9e5a'],
  shield: ['#e9fdff', '#b8f3ff', '#86ebf5', '#3fb3d6'],
  dark: ['#e3c4ff', '#b77cff', '#7a3fd6', '#3b1f6b'],
  steel: ['#ffffff', '#e5ecf5', '#b8c6d8', '#7f8ea6'],
  bone: ['#fff8e6', '#e8dcc0', '#bfae8f', '#7f6f57'],
  light: ['#ffffff', '#fff1ac', '#e2ae4d', '#ad712e'],
  crystal: ['#fff0fb', '#f0d9ed', '#c99be0', '#7c5aa8'],
  confetti: ['#ffd16a', '#86ebf5', '#ff7ab6', '#80efbd', '#b98cf5', '#ff9a6b'],
};

export function createFx(scene) {
  const canvas = document.createElement('canvas');
  canvas.className = 'fx-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  scene.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  let parts = [];
  let projectiles = [];
  let rings = []; // shockwave rings and slash streaks
  let sprites = []; // frame-by-frame pixel skill effects (js/skillfx.js)
  let skill = null; // the skillfx module once loaded
  let weather = null; // ambient emitter for the nest
  let weatherClock = 0;
  let frozenUntil = 0; // hit-stop
  let raf = 0;
  let last = 0;
  let w = 0, h = 0;

  const resize = () => {
    const r = scene.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    w = r.width; h = r.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(scene);

  function loop(t) {
    let dt = Math.min(0.05, (t - (last || t)) / 1000);
    last = t;
    if (performance.now() < frozenUntil) dt = 0;
    ctx.clearRect(0, 0, w, h);
    if (weather && !calm()) {
      weatherClock += dt;
      while (weatherClock > weather.every) { weatherClock -= weather.every; parts.push(weather.spawn()); }
    }
    sprites = sprites.filter((sp) => {
      sp.t += dt;
      const meta = skill?.EFFECTS?.[sp.name];
      if (!meta) { sp.done(); return false; }
      const f = Math.floor(sp.t * (meta.fps || 20));
      if (f >= meta.frames) { sp.done(); return false; }
      ctx.save();
      ctx.globalCompositeOperation = meta.blend === 'lighter' ? 'lighter' : 'source-over';
      skill.drawEffect(ctx, sp.name, f, sp.at.x, sp.at.y, sp.scale, sp.palette, { flip: sp.flip, rotate: sp.rotate });
      ctx.restore();
      return true;
    });
    ctx.globalCompositeOperation = 'lighter';
    rings = rings.filter((r) => {
      r.life -= dt;
      if (r.life <= 0) return false;
      const k = 1 - r.life / r.max;
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width * (1 - k) + 1;
      ctx.beginPath();
      if (r.slash) {
        // a crescent sweep that grows across the target
        const a0 = r.angle - 1.1, a1 = r.angle - 1.1 + 2.2 * Math.min(1, k * 2.2);
        ctx.arc(r.x, r.y, r.size, a0, a1);
      } else ctx.arc(r.x, r.y, r.size * (0.25 + k), 0, Math.PI * 2);
      ctx.stroke();
      return true;
    });
    // projectiles leave a sparkling trail
    projectiles = projectiles.filter((p) => {
      p.t += dt / p.dur;
      const k = Math.min(1, p.t);
      const e = k * k * (3 - 2 * k);
      const x = p.from.x + (p.to.x - p.from.x) * e;
      const y = p.from.y + (p.to.y - p.from.y) * e - Math.sin(Math.PI * k) * p.arc;
      if (p.sprite && skill?.EFFECTS?.[p.sprite]) {
        const meta = skill.EFFECTS[p.sprite];
        // direction of travel = derivative of the eased arc path
        const de = Math.max(0.05, 6 * k * (1 - k));
        const dx = (p.to.x - p.from.x) * de, dy = (p.to.y - p.from.y) * de - Math.PI * Math.cos(Math.PI * k) * p.arc;
        p.age = (p.age || 0) + dt;
        ctx.save();
        ctx.globalCompositeOperation = meta.blend === 'lighter' ? 'lighter' : 'source-over';
        skill.drawEffect(ctx, p.sprite, Math.floor(p.age * (meta.fps || 20)) % meta.frames, x, y, p.scale || 2, p.palette, { flip: dx < 0, rotate: dx < 0 ? Math.atan2(-dy, -dx) : Math.atan2(dy, dx) });
        ctx.restore();
      }
      for (let i = 0; i < 3; i++) parts.push({ x, y, vx: rand(-40, 40), vy: rand(-40, 40), g: 0, life: 0.4, max: 0.4, size: rand(3, 7), color: pick(p.colors), shrink: true });
      if (!(p.sprite && skill?.EFFECTS?.[p.sprite])) {
        ctx.fillStyle = p.colors[0];
        ctx.fillRect(x - p.size / 2, y - p.size / 2, p.size, p.size);
        ctx.fillStyle = p.colors[1];
        ctx.fillRect(x - p.size / 2 - 2, y - p.size / 2 + 2, p.size + 4, p.size - 4);
      }
      if (k >= 1) { p.done(); return false; }
      return true;
    });
    parts = parts.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) return false;
      p.vy += p.g * dt;
      p.vx *= p.drag || 1;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      const s = Math.max(1, Math.round(p.size * (p.shrink ? p.life / p.max : 1)));
      if (s >= 5) { ctx.globalAlpha *= 0.35; ctx.fillRect(Math.round(p.x - s), Math.round(p.y - s), s * 2, s * 2); ctx.globalAlpha = Math.max(0, p.life / p.max); }
      ctx.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
      return true;
    });
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    raf = parts.length || projectiles.length || rings.length || sprites.length || weather ? requestAnimationFrame(loop) : 0;
    if (!raf) last = 0;
  }
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

  // Position of an element's centre (or a point inside it) relative to the scene.
  // Works while the camera is zoomed: screen offsets are divided by the scene's scale.
  function point(el, fx = 0.5, fy = 0.5) {
    const s = scene.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const k = s.width / (scene.offsetWidth || s.width) || 1;
    return { x: (r.left - s.left + r.width * fx) / k, y: (r.top - s.top + r.height * fy) / k };
  }

  return {
    point,
    burst(at, colors, { count = 22, speed = 220, gravity = 380, life = 0.7, size = [4, 10], up = false, ring = true } = {}) {
      if (calm()) count = Math.min(count, 6);
      if (ring) {
        rings.push({ x: at.x, y: at.y, size: 46 + count, width: 8, life: 0.4, max: 0.4, color: colors[1] });
        rings.push({ x: at.x, y: at.y, size: 26 + count / 2, width: 12, life: 0.25, max: 0.25, color: colors[0] });
      }
      for (let i = 0; i < count; i++) {
        const a = up ? rand(-Math.PI * 0.85, -Math.PI * 0.15) : rand(0, Math.PI * 2);
        const v = rand(speed * 0.35, speed);
        parts.push({ x: at.x, y: at.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: gravity, life: rand(life * 0.6, life), max: life, size: rand(size[0], size[1]), color: pick(colors), drag: 0.985, shrink: true });
      }
      kick();
    },
    slash(at, colors, angle = 0.6) {
      if (calm()) return;
      rings.push({ slash: true, x: at.x - 6, y: at.y + 4, size: 52, width: 10, angle, life: 0.32, max: 0.32, color: colors[0] });
      rings.push({ slash: true, x: at.x - 6, y: at.y + 4, size: 44, width: 6, angle, life: 0.32, max: 0.32, color: colors[1] });
      kick();
    },
    rise(at, colors, count = 14) {
      for (let i = 0; i < (calm() ? 4 : count); i++) {
        parts.push({ x: at.x + rand(-26, 26), y: at.y + rand(-10, 20), vx: rand(-10, 10), vy: rand(-90, -40), g: -20, life: rand(0.6, 1.1), max: 1.1, size: rand(2, 5), color: pick(colors) });
      }
      kick();
    },
    confetti() {
      for (let i = 0; i < (calm() ? 20 : 120); i++) {
        parts.push({ x: rand(0, w), y: rand(-40, 0), vx: rand(-40, 40), vy: rand(40, 160), g: 120, life: rand(1.6, 2.6), max: 2.6, size: rand(3, 6), color: pick(PALETTES.confetti), drag: 0.99 });
      }
      kick();
    },
    setSkillFx(mod) { skill = mod; },
    freeze(ms) { frozenUntil = performance.now() + ms; },
    hasSprite(name) { return !!skill?.EFFECTS?.[name]; },
    // Play a pixel skill effect; resolves when its last frame has shown.
    sprite(name, at, { palette, scale = 3, flip = false, rotate = 0 } = {}) {
      const meta = skill?.EFFECTS?.[name];
      if (!meta || calm()) return Promise.resolve(false);
      const sp = { name, at, palette, scale, flip, rotate, t: 0, done: () => {} };
      const run = new Promise((done) => { sp.done = () => done(true); sprites.push(sp); kick(); });
      return within(run, (meta.frames / (meta.fps || 20)) * 1000 + 150);
    },
    spriteKind(name) { return skill?.EFFECTS?.[name]?.kind || null; },
    // Gentle ambient particles for each nest.
    setWeather(element) {
      const W = {
        ice: { every: 0.07, c: ['#ffffff', '#d6f5f0', '#9fd8ea'], vy: [25, 55], vx: [-18, 8], size: [2, 4] },
        bone: { every: 0.12, c: ['#f2e7cb', '#c3b9aa', '#ffb36b'], vy: [-25, -8], vx: [-10, 10], size: [2, 3], rise: true },
        dark: { every: 0.11, c: ['#bd7791', '#b77cff', '#7a3fd6'], vy: [-22, -6], vx: [-8, 8], size: [2, 4], rise: true },
        light: { every: 0.1, c: ['#fff1ac', '#ffe48a', '#ffffff'], vy: [-18, -4], vx: [-6, 6], size: [1, 3], rise: true },
        crystal: { every: 0.12, c: ['#f0d9ed', '#c99be0', '#ffffff'], vy: [8, 22], vx: [-6, 6], size: [2, 3] },
      }[element];
      if (!W) { weather = null; return; }
      weather = { every: W.every, spawn: () => ({ x: rand(0, w), y: W.rise ? rand(h * 0.5, h) : rand(-10, h * 0.2), vx: rand(...W.vx), vy: rand(...W.vy), g: 0, life: rand(3, 6), max: 6, size: rand(...W.size), color: pick(W.c) }) };
      kick();
    },
    projectile(from, to, colors, { duration = 0.42, arc = 26, size = 12, sprite = null, palette, scale = 2 } = {}) {
      if (calm()) return Promise.resolve();
      const p = { from, to, colors, dur: duration, arc, size, t: 0, sprite, palette, scale, done: () => {} };
      const flight = new Promise((done) => { p.done = done; projectiles.push(p); kick(); });
      return within(flight, duration * 1000 + 120).then(() => { projectiles = projectiles.filter((x) => x !== p); });
    },
    destroy() { weather = null; ro.disconnect(); if (raf) cancelAnimationFrame(raf); canvas.remove(); },
  };
}

// ---- DOM tweens ----
export function dash(el, dx, ms = 360) {
  if (!el || calm()) return Promise.resolve();
  const a = el.animate([
    { transform: 'translateX(0)' },
    { transform: `translateX(${dx * 0.15}px) translateY(-6px)`, offset: 0.25 },
    { transform: `translateX(${dx}px)`, offset: 0.5 },
    { transform: 'translateX(0)' },
  ], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1)' });
  return within(a.finished.catch(() => {}), ms + 80);
}
export function shake(el, power = 6) {
  if (!el || calm()) return;
  const p = Math.min(14, power);
  el.animate([
    { transform: 'translate(0,0)' }, { transform: `translate(${-p}px, ${p / 2}px)` }, { transform: `translate(${p}px, ${-p / 3}px)` },
    { transform: `translate(${-p / 2}px, ${p / 3}px)` }, { transform: 'translate(0,0)' },
  ], { duration: 280, easing: 'ease-out' });
}
export function flash(el) {
  if (!el) return;
  el.animate([{ filter: 'brightness(3) saturate(0)' }, { filter: 'none' }], { duration: 220, easing: 'ease-out' });
}
export function shield(layer) {
  if (!layer) return;
  const b = document.createElement('span');
  b.className = 'fx-shield';
  layer.appendChild(b);
  b.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: 'translate(-50%,-50%) scale(1.05)', opacity: 1, offset: 0.4 }, { transform: 'translate(-50%,-50%) scale(1.2)', opacity: 0 }],
    { duration: calm() ? 200 : 700, easing: 'ease-out' }).finished.then(() => b.remove()).catch(() => b.remove());
}
// A copy of the played card flies to its target and fades out.
export function flyCard(fromRect, toEl) {
  if (!fromRect || !toEl || calm()) return Promise.resolve();
  const to = toEl.getBoundingClientRect();
  const ghost = document.createElement('div');
  ghost.className = 'fx-card-ghost';
  Object.assign(ghost.style, { left: `${fromRect.left}px`, top: `${fromRect.top}px`, width: `${fromRect.width}px`, height: `${fromRect.height}px` });
  document.body.appendChild(ghost);
  const dx = to.left + to.width / 2 - (fromRect.left + fromRect.width / 2);
  const dy = to.top + to.height / 2 - (fromRect.top + fromRect.height / 2);
  const a = ghost.animate([
    { transform: 'translate(0,0) scale(1) rotate(0deg)', opacity: 1 },
    { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(.8) rotate(-8deg)`, opacity: 1, offset: 0.55 },
    { transform: `translate(${dx}px, ${dy}px) scale(.3) rotate(6deg)`, opacity: 0 },
  ], { duration: 380, easing: 'cubic-bezier(.4,.1,.3,1)' });
  return within(a.finished.catch(() => {}), 460).then(() => ghost.remove());
}
