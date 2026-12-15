import * as C from './config.js';
import { createStore } from './store.js';
import { bossFor } from './bosses.js';
import { viewArena, viewBattle, leaveBattle } from './arena.js';
import {
  nextRuns, describeWeekly, bothTimes, weeklyGoogleUrl, weeklyIcs, DAYS, DAY_ORDER, TIME_CHOICES as RUN_TIMES_GMT8, timeLabel as gmtTimeLabel, SERVER_LABEL,
} from './schedule.js';
import {
  viewHero, viewRoom, heroChip, heroSlot, bossSlot, battleScene, mountSprites, stopSprites, toggleHeroMenu,
  hasHero, heroTitle, progress, levelFor, expForClear, SPEC_LEVEL,
} from './game.js';
import {
  html, raw, $, $$, setHTML, toast, avatar, classChip, roleChip, tagChip, nstgBadge, options, timeAgo, timeUntil,
  localTime, isFuture, startLabel, openModal, closeModal, copyText, debounce, ICONS,
} from './ui.js';

const ONE_SERVER = C.SERVERS.length === 1;
const nstgOptions = () => C.NSTG.map((label, i) => ({ value: i + 1, label }));
const classOptions = (selected) => options(C.CLASSES.map((c) => c.name), selected, 'Choose class…');
// "Add to calendar" for scheduled runs (assumes about 1 hour per run).
const calStamp = (d) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const runDetails = (p) => `${C.nestInfo(p.kind).label} (${C.nestInfo(p.kind).size}-man) on ${p.server}. Party page: ${location.origin}${location.pathname}#/party/${p.id}`;
const googleCalendarUrl = (p) => {
  const s = new Date(p.starts_at);
  const q = new URLSearchParams({ action: 'TEMPLATE', text: `DNPals: ${p.title}`, dates: `${calStamp(s)}/${calStamp(s.getTime() + H)}`, details: runDetails(p) });
  return `https://calendar.google.com/calendar/render?${q}`;
};
function downloadIcs(p) {
  const esc = (t) => String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, (c) => `\\${c}`).replace(/\r?\n/g, '\\n');
  const s = new Date(p.starts_at);
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DNPals//Party Finder//EN', 'BEGIN:VEVENT',
    `UID:${p.id}@dnpals`, `DTSTAMP:${calStamp(Date.now())}`, `DTSTART:${calStamp(s)}`, `DTEND:${calStamp(s.getTime() + H)}`,
    `SUMMARY:${esc(`DNPals: ${p.title}`)}`, `DESCRIPTION:${esc(runDetails(p))}`,
    'BEGIN:VALARM', 'TRIGGER:-PT15M', 'ACTION:DISPLAY', 'DESCRIPTION:Your Dragon Nest run starts in 15 minutes', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  downloadText('dnpals-run.ics', ics);
}
function downloadText(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/calendar' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// Scheduling helpers for the "Post a party" calendar.
const RUN_TIMES = ['12:00', '15:00', '18:00', '19:00', '20:00', '21:00', '22:00', '23:00'];
const dayKey = (d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
const timeLabel = (t) => { const [h, m] = t.split(':').map(Number); return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }); };
const charLabel = (c) => `${c.name} · ${c.class}${c.nstg ? ` · ${C.nstgLabel(c.nstg)}` : ''}`;

const view = $('#view');

// Style preview: ?theme=a loads css/theme-a.css instead of the normal stylesheet.
const previewTheme = new URLSearchParams(location.search).get('theme');
if (previewTheme && /^[a-z0-9-]{1,20}$/.test(previewTheme)) {
  const link = document.querySelector('link[rel="stylesheet"][href^="css/"]');
  if (link) link.href = `css/theme-${previewTheme}.css`;
}
const H = 3600e3;
let store;
let me = null;            // signed-in user { id, provider } or null
let myProfile = null;
let myChars = [];
let pendingForMe = 0;     // join requests waiting on parties I lead
let route = { name: 'browse' };
let partiesCache = [];
let filters = JSON.parse(sessionStorage.getItem('dnpals-filters') || '{}');

// ===================================================================== boot
async function boot() {
  try {
    store = await createStore();
  } catch (e) {
    setHTML(view, html`<div class="panel center"><h2>Couldn't load</h2><p class="muted">${e.message}</p></div>`);
    return;
  }
  if (store.mode === 'demo') $('#demo-banner').hidden = false;

  me = await store.init().catch((e) => { toast(e.message, 'error'); return null; });
  if (store.authError) toast(`Sign-in failed: ${store.authError}`, 'error');
  await loadMe();

  store.onAuthChange(async (u) => {
    me = u;
    await loadMe();
    closeModal();
    if (me) toast(`Welcome, ${myProfile?.display_name || 'adventurer'}!`, 'ok');
    if (me && maybeOnboard()) return;
    renderHeader();
    render();
  });
  store.subscribe(onLiveChange);

  window.addEventListener('hashchange', () => {
    route = parseRoute();
    // Smooth cross-fade between pages where the browser supports it.
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (document.startViewTransition && !calm && !document.hidden) {
      const t = document.startViewTransition(() => render(true, true));
      t.ready.catch(() => {}); t.finished.catch(() => {}); // ignore aborted transitions (e.g. tab hidden)
    } else render(true);
  });
  document.addEventListener('click', onClick);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });
  setInterval(() => { if (route.name === 'browse') renderBrowseList(); }, 60e3); // drop expired listings

  // Coming back from Discord/Google: go back to where the player was.
  const back = me && sessionStorage.getItem('dnpals-return');
  sessionStorage.removeItem('dnpals-return');
  if (me && maybeOnboard()) return;
  if (back && back !== location.hash) { location.hash = back; return; }

  route = parseRoute();
  render(true);
}

async function loadMe() {
  myProfile = null; myChars = []; pendingForMe = 0;
  if (!me) { renderHeader(); return; }
  [myProfile, myChars] = await Promise.all([
    store.getProfile(me.id).catch(() => null),
    store.listCharacters(me.id).catch(() => []),
  ]);
  await refreshBadge();
}

async function refreshBadge() {
  if (!me) return;
  try {
    const { hosting } = await store.myActivity();
    pendingForMe = hosting
      .filter((p) => p.status === 'open' && new Date(p.expires_at) > Date.now())
      .reduce((n, p) => n + p.members.filter((m) => m.status === 'pending').length, 0);
  } catch { pendingForMe = 0; }
  renderHeader();
}

// A profile is complete when it has a name, a Discord username and a character with class + NSTG.
// Email accounts have no Discord, so only Discord accounts need a Discord username.
// Only real Discord addresses: profile links (discord.com/users/…) or invites (discord.gg/…).
const DISCORD_LINK = /^https:\/\/(www\.|ptb\.|canary\.)?(discord\.com|discordapp\.com|discord\.gg)\/[^\s<>"']+$/i;
const discordLink = (p) => (p?.discord_link && DISCORD_LINK.test(p.discord_link) ? p.discord_link : null);
const viaDiscord = () => me?.provider === 'discord';
const hasDiscord = (p) => !!(p?.discord_handle && discordLink(p));
// "Copy username" + "Open Discord" buttons for a player.
const discordButtons = (p, cls = '') => (p?.discord_handle || discordLink(p) ? html`
  <div class="discord-row ${cls}">
    ${p.discord_handle ? html`<button class="btn btn-discord btn-sm" data-action="copy" data-text="${p.discord_handle}" title="Copy Discord username">${ICONS.discord} ${p.discord_handle}</button>` : ''}
    ${discordLink(p) ? html`<a class="btn btn-sm" href="${discordLink(p)}" target="_blank" rel="noopener noreferrer nofollow">Open Discord ↗</a>` : ''}
  </div>` : '');
const profileComplete = () => !!(myProfile?.display_name && hasHero(myProfile) && hasDiscord(myProfile) && myChars.some((c) => c.class && c.nstg));
const missingSteps = () => [
  !hasHero(myProfile) && 'your pixel hero',
  !hasDiscord(myProfile) && (viaDiscord() ? 'your Discord details (log out and log in again with Discord to fill them in)' : 'your Discord username and Discord link'),
  !myChars.some((c) => c.class && c.nstg) && 'a character (IGN, class and NSTG)',
].filter(Boolean);
const gatePanel = (what) => html`
  <section class="gate panel">
    <h2>Finish your profile first</h2>
    <p>Before you can ${what}, add ${missingSteps().join(' and ')}. It takes a minute, and it helps leaders know who they're inviting.</p>
    <a class="btn btn-primary" href="${hasHero(myProfile) ? '#/me?welcome' : '#/hero'}">${hasHero(myProfile) ? 'Complete my profile' : 'Create my hero'}</a>
  </section>`;

// New players go to their profile until it's complete.
function maybeOnboard() {
  if (profileComplete()) return false;
  const key = `dnpals-onboarded-${me.id}`;
  if (sessionStorage.getItem(key)) return false;
  sessionStorage.setItem(key, '1');
  location.hash = hasHero(myProfile) ? '#/me?welcome' : '#/hero';
  return true;
}

// ==================================================================== router
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, '');
  if (/^(access_token|error)/.test(h)) return { name: 'browse' };
  const [path, qs] = h.split('?');
  const [a, b, c] = path.split('/').filter(Boolean);
  if (!a) return { name: 'browse' };
  if (a === 'new') return { name: 'new', permanent: qs === 'permanent' };
  if (a === 'party' && b) return { name: 'party', id: b };
  if (a === 'me') return { name: 'me', welcome: qs === 'welcome' };
  if (a === 'u' && b) return { name: 'user', id: b };
  if (a === 'hero') return { name: 'hero' };
  if (a === 'parties') return { name: 'parties' };
  if (a === 'services') return { name: 'services' };
  if (a === 'arena' && b === 'battle' && c) return { name: 'battle', id: c };
  if (a === 'arena') return { name: 'arena' };
  if (a === 'service' && b) return { name: 'service', id: b };
  if (a === 'room') return { name: 'room', id: b || 'me' };
  return { name: 'notfound' };
}

const VIEWS = {
  browse: viewBrowse, new: viewNew, party: viewParty, me: viewMe, user: viewUser, parties: viewMyParties, services: viewServices, service: viewService,
  arena: () => viewArena({ view, me, myProfile, signInPanel }),
  battle: (r) => viewBattle({ view, me, myProfile, id: r.id, signInPanel }),
  hero: () => viewHero({ view, store, me, myProfile, myChars, signInPanel, onSaved: (p) => { myProfile = p; renderHeader(); location.hash = profileComplete() ? '#/room/me' : '#/me?welcome'; } }),
  room: (r, current) => viewRoom({ view, store, me, id: r.id, current, onSpecChosen: async () => { myProfile = await store.getProfile(me.id); render(); } }),
  notfound: async () => setHTML(view, html`<div class="panel center"><h2>Page not found</h2><a class="btn" href="#/">Back to parties</a></div>`),
};

let renderSeq = 0;
async function render(fresh = false, quiet = false) {
  const seq = ++renderSeq;
  renderHeader();
  const saved = fresh ? null : snapshotForms();
  if (fresh) { if (!quiet) setHTML(view, html`<div class="loading"><span class="spinner"></span></div>`); window.scrollTo(0, 0); }
  stopSprites(view);
  leaveBattle();
  try {
    await VIEWS[route.name](route, () => seq === renderSeq);
    if (seq === renderSeq) mountSprites(view);
  } catch (e) {
    console.error(e);
    if (seq === renderSeq) setHTML(view, html`<div class="panel center"><h2>Something went wrong</h2><p class="muted">${e.message}</p><a class="btn" href="#/">Back to parties</a></div>`);
  }
  if (saved && seq === renderSeq) restoreForms(saved);
}

// Keep what the player was typing when live updates re-draw the page.
function snapshotForms() {
  const vals = {};
  $$('#view form [name]').forEach((el) => { vals[fieldKey(el)] = el.type === 'checkbox' || el.type === 'radio' ? el.checked : el.value; });
  const a = document.activeElement;
  return { vals, focus: a && a.name && a.form ? fieldKey(a) : null };
}
function restoreForms({ vals, focus }) {
  $$('#view form [name]').forEach((el) => {
    const k = fieldKey(el);
    if (!(k in vals)) return;
    if (el.type === 'checkbox' || el.type === 'radio') el.checked = vals[k]; else el.value = vals[k];
    if (k === focus) el.focus();
  });
}
const fieldKey = (el) => `${el.form?.id}:${el.name}:${el.type === 'radio' || el.type === 'checkbox' ? el.value : ''}`;

const onLiveChange = debounce((ev) => {
  if (me && !['messages', 'services', 'party_rsvps', 'service_messages', 'service_threads'].includes(ev.table)) refreshBadge();
  if (route.name === 'service') {
    if (ev.table === 'service_messages' && ev.party_id === svcThreadId) loadSvcChat(svcThreadId);
    else if (ev.table === 'service_threads' || ev.table === 'services') render();
    return;
  }
  if (['service_messages', 'service_threads'].includes(ev.table)) return;
  if (route.name === 'services') { if (ev.table === 'services') render(); return; }
  if (ev.table === 'services') return;
  if (route.name === 'browse' && ev.table !== 'messages') render();
  else if (route.name === 'party' && ev.party_id === route.id) {
    if (ev.table === 'messages') loadChat(route.id); else render();
  } else if ((route.name === 'me' || route.name === 'parties') && ev.table !== 'messages') render();
}, 300);

// ==================================================================== header
function renderHeader() {
  const tab = (names) => (names.includes(route.name) ? raw('class="active" aria-current="page"') : '');
  setHTML($('#nav'), html`
    <a href="#/" ${tab(['browse', 'new', 'party'])}>⚔️ Party Finder</a>
    ${me ? html`<a href="#/parties" ${tab(['parties'])}>🛡 My Parties${pendingForMe ? html` <span class="badge-count" title="Join requests waiting">${pendingForMe}</span>` : ''}</a>` : ''}
    <a href="#/services" ${tab(['services', 'service'])}>💰 Services</a>
    <a href="#/arena" ${tab(['arena', 'battle'])}>🎮 Arena</a>`);
  stopSprites($('#auth'));
  setHTML($('#auth'), html`${ONE_SERVER ? html`<span class="server-pill" title="Server">${C.SERVERS[0]}</span>` : ''}${me
    ? (hasHero(myProfile) ? heroChip(myProfile)
      : html`<a class="btn btn-primary btn-sm" href="#/hero">🎨 Create hero</a>
             <a class="me-link" href="#/me">${avatar(myProfile, 'sm')}<span>${myProfile?.display_name || 'Me'}</span></a>
             <button class="btn btn-ghost btn-sm" data-action="signout">Log out</button>`)
    : html`<button class="btn btn-primary btn-sm" data-action="signin">Log in</button>`}`);
  mountSprites($('#auth'));
}

function openSignIn(reason) {
  openModal(html`
    <button class="modal-x" data-action="close-modal" aria-label="Close">×</button>
    <h2>${C.SITE_NAME} account</h2>
    <p class="muted">${reason || 'Sign in with Discord, or use a username and password (no email needed).'}</p>
    <button class="btn btn-discord btn-block" data-action="provider" data-provider="discord">${ICONS.discord} Continue with Discord</button>
    <p class="fine">Discord fills in your name, Discord username and Discord link for you.</p>
    <div class="or-divider"><span>or use a username</span></div>
    <div class="auth-tabs" role="tablist">
      <button type="button" role="tab" class="auth-tab active" data-mode="login" aria-selected="true">Log in</button>
      <button type="button" role="tab" class="auth-tab" data-mode="register" aria-selected="false">Create account</button>
    </div>
    <form id="auth-form" class="stack" autocomplete="on">
      <label>Username
        <input name="username" required minlength="3" maxlength="20" pattern="[A-Za-z0-9_]{3,20}" autocomplete="username"
          autocapitalize="none" spellcheck="false" placeholder="e.g. kaizer_88">
        <span class="hint" data-register hidden>3 to 20 letters, numbers or _. This is your public name and can't be changed later.</span>
      </label>
      <label>Password
        <input name="password" type="password" required minlength="8" maxlength="72" autocomplete="current-password" placeholder="At least 8 characters">
      </label>
      <label data-register hidden>Repeat password
        <input name="password2" type="password" minlength="8" maxlength="72" autocomplete="new-password">
      </label>
      <p class="fine" data-register hidden>⚠️ There's no email on your account, so a forgotten password can't be reset by email. Save it in your password manager.</p>
      <button class="btn btn-primary btn-block" id="auth-submit">Log in</button>
    </form>
    ${store.mode === 'demo' ? html`<p class="fine demo-note">Demo mode: accounts live only in this browser.</p>` : ''}`);

  const f = $('#auth-form');
  let mode = 'login';
  const setMode = (m) => {
    mode = m;
    $$('.auth-tab').forEach((t) => { const on = t.dataset.mode === m; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
    $$('[data-register]', f).forEach((el) => { el.hidden = m !== 'register'; });
    f.password2.required = m === 'register';
    f.password.autocomplete = m === 'register' ? 'new-password' : 'current-password';
    $('#auth-submit').textContent = m === 'register' ? 'Create account' : 'Log in';
  };
  $$('.auth-tab').forEach((t) => t.addEventListener('click', () => setMode(t.dataset.mode)));
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = f.username.value.trim().toLowerCase();
    const password = f.password.value;
    if (!/^[a-z0-9_]{3,20}$/.test(username)) return toast('Username: 3 to 20 letters, numbers or _ only.', 'error');
    if (mode === 'register' && password !== f.password2.value) return toast("The two passwords don't match.", 'error');
    const btn = $('#auth-submit');
    btn.disabled = true;
    try {
      if (mode === 'register') await store.register(username, password);
      else await store.login(username, password);
      // the rest happens in onAuthChange
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  });
}

const signInPanel = (msg) => html`
  <div class="panel center narrow">
    <h2>Log in first</h2>
    <p class="muted">${msg}</p>
    <button class="btn btn-primary" data-action="signin">Log in or create an account</button>
  </div>`;

// =================================================================== helpers
function slots(p) {
  const accepted = (p.members || []).filter((m) => m.status === 'accepted').length;
  const pending = (p.members || []).filter((m) => m.status === 'pending').length;
  const filled = accepted + 1;
  return { filled, size: p.size, free: p.size - filled, pending };
}
// Listed in the Party Finder: open, not expired, and (for permanent parties) currently recruiting.
const isLive = (p) => p.status === 'open' && new Date(p.expires_at) > Date.now() && (!p.permanent || new Date(p.recruit_until || 0) > Date.now());
const recruiting = (p) => p.permanent && isLive(p);
// When the next run is: one-off start time, or the next weekly run for permanent parties.
function nextRunOf(p) {
  if (p.permanent) return nextRuns(p.schedule_days || [], p.schedule_time, 1)[0]?.at || null;
  return p.starts_at ? new Date(p.starts_at) : null;
}
const charLine = (c) => (c ? html`<span class="ign">${c.name}</span> ${classChip(c.class)} ${nstgBadge(c.nstg)}` : html`<span class="muted">No character picked</span>`);

function slotMeter(p) {
  const s = slots(p);
  const pips = s.size <= 8 ? html`<span class="pips">${Array.from({ length: s.size }, (_, i) => html`<i class="${i < s.filled ? 'on' : ''}"></i>`)}</span>` : '';
  return html`<span class="slots ${s.free <= 0 ? 'full' : ''}">${pips}${s.filled}/${s.size}</span>`;
}

// Quick Match: which open parties fit this character?
function matchScore(p, ch) {
  if (me && p.leader_id === me.id) return null;
  if (me && p.members.some((m) => m.user_id === me.id)) return null;
  if (slots(p).free <= 0) return null;
  if (p.min_nstg && (ch.nstg || 0) < p.min_nstg) return null;
  const canDo = C.classInfo(ch.class).roles;
  let score = 0;
  if (p.roles_needed.length) {
    if (!p.roles_needed.some((r) => canDo.includes(r))) return null;
    score += 3;
  } else score += 1;
  if (p.auto_accept) score += 2;
  if (!isFuture(p.starts_at)) score += 1;
  return score;
}

// ==================================================================== browse
async function viewBrowse(_r, current) {
  const list = await store.listParties();
  if (!current()) return;
  partiesCache = list;
  const matchChar = myChars.find((c) => c.id === filters.match);
  setHTML(view, html`
    <section class="hero">
      <div>
        <span class="hero-kicker">${C.SERVERS[0]} · Raid Finder</span>
        <h1>Dragon Nest SEA Raid Finder</h1>
        <p>Find a raid party for Paradox Frozen, Bone, Black Trial, Gold Dragon Nest, RCR EX and Empress Dragon Nest, or post your own and let raiders come to you.</p>
      </div>
      <a class="btn btn-primary btn-lg" href="#/new">+ Post a raid</a>
    </section>

    <section class="quickmatch ${matchChar ? 'active' : ''}">
      <div class="qm-text">
        <strong>⚡ Quick Match</strong>
        <span class="muted">${me
          ? (myChars.length ? 'Pick your character. We show parties that need your role, accept your NSTG and have a free slot.' : 'Add your character to your profile and we can match you instantly.')
          : 'Log in and add your character to get matched instantly.'}</span>
      </div>
      ${me && myChars.length ? html`
        <form id="qm-form" class="qm-form">
          <select name="match" aria-label="Character">${options(myChars.map((c) => ({ value: c.id, label: charLabel(c) })), filters.match, 'Choose character…')}</select>
          ${matchChar ? html`<button type="button" class="btn btn-ghost btn-sm" data-action="clear-match">Clear</button>` : ''}
        </form>`
      : me ? html`<a class="btn btn-sm" href="#/me">Add a character</a>`
      : html`<button class="btn btn-sm" data-action="signin">Log in</button>`}
    </section>

    <form class="filters" id="filters" role="search">
      <input type="search" name="q" placeholder="Search title, leader, notes…" value="${filters.q || ''}" aria-label="Search">
      <select name="kind" aria-label="Nest">${options(C.NESTS.map((n) => ({ value: n.id, label: `${n.name} ${n.diff}` })), filters.kind, 'All nests')}</select>
      <select name="tag" aria-label="Category">${options(C.CATEGORIES.map((c) => c.name), filters.tag, 'All categories')}</select>
      <select name="role" aria-label="Role needed">${options(C.ROLES.map((r) => ({ value: r.name, label: `Needs ${r.name}` })), filters.role, 'Any role')}</select>
      <label class="check"><input type="checkbox" name="free" ${filters.free ? raw('checked') : ''}> Free slots</label>
      <label class="check"><input type="checkbox" name="instant" ${filters.instant ? raw('checked') : ''}> Instant join</label>
    </form>
    <p class="result-count muted" id="result-count"></p>
    <div class="grid" id="party-grid"></div>`);
  renderBrowseList();

  $('#filters').addEventListener('input', (e) => {
    const f = e.currentTarget;
    Object.assign(filters, { q: f.q.value, kind: f.kind.value, tag: f.tag.value, role: f.role.value, free: f.free.checked, instant: f.instant.checked });
    sessionStorage.setItem('dnpals-filters', JSON.stringify(filters));
    renderBrowseList();
  });
  $('#filters').addEventListener('submit', (e) => e.preventDefault());
  $('#qm-form')?.addEventListener('change', (e) => {
    filters.match = e.target.value || null;
    sessionStorage.setItem('dnpals-filters', JSON.stringify(filters));
    render();
  });
}

function renderBrowseList() {
  const grid = $('#party-grid');
  if (!grid) return;
  const q = (filters.q || '').trim().toLowerCase();
  const matchChar = myChars.find((c) => c.id === filters.match);
  let list = partiesCache.filter((p) => {
    if (!isLive(p)) return false;
    if (filters.kind && p.kind !== filters.kind) return false;
    if (filters.tag && !(p.tags || []).includes(filters.tag)) return false;
    if (filters.role && !p.roles_needed.includes(filters.role)) return false;
    if (filters.free && slots(p).free <= 0) return false;
    if (filters.instant && !p.auto_accept) return false;
    if (q && ![p.title, p.notes, p.leader?.display_name, C.nestInfo(p.kind).label, ...(p.tags || [])]
      .some((v) => v && v.toLowerCase().includes(q))) return false;
    return true;
  });
  if (matchChar) {
    list = list.map((p) => ({ p, s: matchScore(p, matchChar) })).filter((x) => x.s != null)
      .sort((a, b) => b.s - a.s).map((x) => x.p);
  }
  setHTML($('#result-count'), matchChar
    ? html`<strong>${list.length}</strong> match${list.length === 1 ? '' : 'es'} for ${charLabel(matchChar)}, best first`
    : html`${list.length} open part${list.length === 1 ? 'y' : 'ies'}`);
  stopSprites(grid);
  setHTML(grid, list.length ? list.map((p, i) => partyCard(p, i)) : html`
    <div class="empty">
      <div class="empty-art">🐉</div>
      <h3>No parties match right now</h3>
      <p class="muted">Be the first! Post a party and people will find you.</p>
      <a class="btn btn-primary" href="#/new">Post a party</a>
    </div>`);
  mountSprites(grid); // filters re-draw the grid outside render(), so start the posters here
}

// Dragon poster at the top of each party card, colored by the nest's boss.
function cardArt(n) {
  const boss = bossFor(n.name);
  const [shade, , light] = boss.colors || ['#2a2140', '', '#8a6fd1'];
  return html`<div class="card-art" style="--a:${light};--b:${shade}">
    ${bossSlot(n.name, { cls: 'card-boss', defeated: true })}
    <span class="card-art-name">${boss.name}${boss.title ? ` · ${boss.title}` : ''}</span>
  </div>`;
}

function partyCard(p, i = 0) {
  const n = C.nestInfo(p.kind);
  const mine = me && p.leader_id === me.id;
  const next = nextRunOf(p);
  return html`
    <a class="card party-card ${mine ? 'mine' : ''} ${p.permanent ? 'is-static' : ''}" href="#/party/${p.id}" style="--i:${Math.min(i, 12)}">
      ${cardArt(n)}
      <div class="card-top">
        <span class="badge">${n.diff} · ${n.size}-man</span>
        ${p.permanent ? html`<span class="badge static" title="Permanent party (static team)">🛡 Static team</span>` : ''}
        ${p.auto_accept ? html`<span class="badge instant" title="No approval needed">⚡ Instant join</span>` : ''}
        ${p.permanent
          ? html`<span class="when later" title="${describeWeekly(p.schedule_days, p.schedule_time)}">${next ? `Next ${timeUntil(next.toISOString())}` : 'Weekly'}</span>`
          : html`<span class="when ${isFuture(p.starts_at) ? 'later' : 'now'}" title="${p.starts_at ? localTime(p.starts_at) : ''}">${startLabel(p.starts_at)}</span>`}
      </div>
      ${p.permanent ? html`<div class="meta schedule-line">📅 ${describeWeekly(p.schedule_days, p.schedule_time)}</div>` : ''}
      <div class="meta"><strong>${n.name}</strong></div>
      <h3>${p.title}</h3>
      <div class="meta">
        <span class="meta-line">${p.min_nstg ? `${C.nstgLabel(p.min_nstg)}+ · ` : ''}${timeAgo(p.created_at)}</span>
      </div>
      ${(p.tags || []).length ? html`<div class="chips">${p.tags.map(tagChip)}</div>` : ''}
      ${p.roles_needed.length ? html`<div class="chips"><span class="muted small">Need</span>${p.roles_needed.map(roleChip)}</div>` : html`<div class="chips"><span class="muted small">Any role welcome</span></div>`}
      <div class="card-foot">
        <span class="leader">${avatar(p.leader, 'sm')}<span>${p.leader?.display_name || 'Unknown'}${mine ? ' (you)' : ''}</span></span>
        ${slotMeter(p)}
      </div>
    </a>`;
}

// ================================================================= new party
// ---- weekly schedule builder (permanent parties). Times are SEA server time (GMT+8). ----
function weeklyBuilder(days = [], time = null, prefix = 'wk') {
  const custom = time && !RUN_TIMES_GMT8.includes(time.slice(0, 5)) ? time.slice(0, 5) : '';
  return html`
    <div class="weekly" data-weekly="${prefix}">
      <div class="cal-head"><span>Which days?</span><span>Tap all that apply</span></div>
      <div class="week-days" role="group" aria-label="Days">
        ${DAY_ORDER.map((d) => html`<label class="day-chip ${d === 0 || d === 6 ? 'weekend' : ''}"><input type="checkbox" name="${prefix}_day" value="${d}" ${days.includes(d) ? raw('checked') : ''}><span>${DAYS[d]}</span></label>`)}
      </div>
      <div class="cal-head"><span>What time?</span><span>Server time (${SERVER_LABEL})</span></div>
      <div class="cal-times" role="radiogroup" aria-label="Time">
        ${RUN_TIMES_GMT8.map((t) => html`<label class="time-chip"><input type="radio" name="${prefix}_time" value="${t}" ${time && time.slice(0, 5) === t ? raw('checked') : ''}><span>${gmtTimeLabel(t)}</span></label>`)}
        <label class="time-chip"><input type="radio" name="${prefix}_time" value="custom" ${custom ? raw('checked') : ''}><span>Other…</span></label>
        <input type="time" name="${prefix}_custom" value="${custom}" ${custom ? '' : raw('hidden')} aria-label="Custom time (GMT+8)">
      </div>
      <p class="sched-summary" data-weekly-summary aria-live="polite"></p>
    </div>`;
}
function readWeekly(form, prefix = 'wk') {
  const days = $$(`[name=${prefix}_day]:checked`, form).map((i) => Number(i.value));
  const t = form.querySelector(`[name=${prefix}_time]:checked`)?.value;
  const time = t === 'custom' ? form.querySelector(`[name=${prefix}_custom]`).value : t;
  return { days, time: time || null };
}
function syncWeekly(form, prefix = 'wk') {
  const box = form.querySelector(`[data-weekly="${prefix}"]`);
  if (!box) return;
  box.querySelector(`[name=${prefix}_custom]`).hidden = form.querySelector(`[name=${prefix}_time]:checked`)?.value !== 'custom';
  const { days, time } = readWeekly(form, prefix);
  const runs = nextRuns(days, time, 2);
  box.querySelector('[data-weekly-summary]').textContent = !days.length || !time
    ? 'Pick at least one day and a time.'
    : `📅 ${describeWeekly(days, time)}. Next: ${runs.map((r) => { const t2 = bothTimes(r.at); return t2.local ? `${t2.server} = ${t2.local}` : t2.server; }).join(' · ')}`;
}

async function viewNew(r = {}) {
  if (!me) return setHTML(view, signInPanel('Log in to post a party.'));
  if (!profileComplete()) return setHTML(view, gatePanel('post a party'));
  const hoursOpts = [[1, '1 hour'], [2, '2 hours'], [3, '3 hours'], [6, '6 hours'], [12, '12 hours'], [24, '1 day'], [72, '3 days']]
    .map(([value, label]) => ({ value, label }));
  const ready = myChars.filter((c) => c.class && c.nstg);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + i); return d; });
  setHTML(view, html`
    <a class="back" href="#/">← All parties</a>
    <h1>Post a party</h1>
    <form id="party-form" class="panel form-grid" autocomplete="off">
      <fieldset class="span-2">
        <legend>What kind of party?</legend>
        <div class="radio-cards">
          <label class="radio-card"><input type="radio" name="ptype" value="once" ${r.permanent ? '' : raw('checked')}>
            <span><strong>⚔️ One-time run</strong><small>A single run. The post disappears after it.</small></span></label>
          <label class="radio-card"><input type="radio" name="ptype" value="static" ${r.permanent ? raw('checked') : ''}>
            <span><strong>🛡 Permanent party</strong><small>A static team with a weekly schedule. Private to members; reopen recruiting any time.</small></span></label>
        </div>
      </fieldset>
      <fieldset class="span-2">
        <legend>Which nest?</legend>
        <div class="nest-picker">
          ${C.NESTS.map((n, i) => html`
            <label class="nest-option">
              <input type="radio" name="kind" value="${n.id}" ${i === 0 ? raw('checked') : ''} required>
              <span class="nest-name">${n.name}</span>
              <span class="nest-diff">${n.diff}</span>
              <span class="nest-size">${n.size}-man</span>
            </label>`)}
        </div>
      </fieldset>
      <label class="span-2">Title
        <input name="title" required minlength="3" maxlength="80" placeholder="e.g. Gold DN HC: need 1 healer, fast clear">
      </label>
      <fieldset class="span-2">
        <legend>Category <span class="opt">pick any that fit</span></legend>
        <div class="toggle-chips">
          ${C.CATEGORIES.map((c) => html`<label class="toggle" style="--c:${c.color}" title="${c.hint}"><input type="checkbox" name="tags" value="${c.name}"><span>${c.name}</span></label>`)}
        </div>
      </fieldset>
      <label>Your character
        <select name="leader_character_id" required>${options(ready.map((c) => ({ value: c.id, label: charLabel(c) })), ready[0]?.id)}</select>
      </label>
      <label>Minimum NSTG <span class="opt">optional</span>
        <select name="min_nstg">${options(nstgOptions(), '', 'Any NSTG')}</select>
      </label>
      <fieldset class="span-2">
        <legend>Looking for <span class="opt">leave empty = anyone</span></legend>
        <div class="toggle-chips">
          ${C.ROLES.map((r) => html`<label class="toggle" style="--c:${r.color}"><input type="checkbox" name="roles" value="${r.name}"><span>${r.name}</span></label>`)}
        </div>
      </fieldset>
      <fieldset class="span-2">
        <legend>How do people join?</legend>
        <div class="radio-cards">
          <label class="radio-card"><input type="radio" name="join" value="approve" checked>
            <span><strong>I approve requests</strong><small>Players ask to join, you accept or decline.</small></span></label>
          <label class="radio-card"><input type="radio" name="join" value="instant">
            <span><strong>⚡ Anyone can join instantly</strong><small>Fastest. Free slots fill up automatically.</small></span></label>
        </div>
      </fieldset>
      <fieldset class="span-2" data-static hidden>
        <legend>Weekly schedule</legend>
        ${weeklyBuilder([6, 0], '21:00')}
      </fieldset>
      <label data-static hidden>Recruit new members for
        <select name="recruit_hours">${options([[6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days']].map(([value, label]) => ({ value, label })), 72)}</select>
        <span class="hint">The party shows in the Party Finder for this long, then becomes members-only. You can reopen recruiting any time.</span>
      </label>
      <fieldset class="span-2" data-once>
        <legend>When?</legend>
        <div class="radio-cards">
          <label class="radio-card"><input type="radio" name="when" value="now" checked><span><strong>Right now</strong><small>Looking for members (LFM) now.</small></span></label>
          <label class="radio-card"><input type="radio" name="when" value="later"><span><strong>📅 Scheduled</strong><small>Pick a day and time on the calendar.</small></span></label>
        </div>
        <div class="schedule" id="schedule" hidden>
          <div class="cal-head"><span>Pick a day</span><span>${days[0].toLocaleDateString(undefined, { month: 'long' })}${days[6].getMonth() !== days[0].getMonth() ? ` / ${days[6].toLocaleDateString(undefined, { month: 'long' })}` : ''}</span></div>
          <div class="cal-days" role="radiogroup" aria-label="Day">
            ${days.map((d, i) => html`
              <label class="cal-day ${d.getDay() === 0 || d.getDay() === 6 ? 'weekend' : ''}">
                <input type="radio" name="sched_day" value="${dayKey(d)}" ${i === 0 ? raw('checked') : ''}>
                <span class="cal-dow">${i === 0 ? 'Today' : i === 1 ? 'Tmrw' : d.toLocaleDateString(undefined, { weekday: 'short' })}</span>
                <span class="cal-date">${d.getDate()}</span>
                <span class="cal-mon">${d.toLocaleDateString(undefined, { month: 'short' })}</span>
              </label>`)}
          </div>
          <div class="cal-head"><span>Pick a time</span><span>Your time zone</span></div>
          <div class="cal-times" role="radiogroup" aria-label="Time">
            ${RUN_TIMES.map((t) => html`<label class="time-chip"><input type="radio" name="sched_time" value="${t}"><span>${timeLabel(t)}</span></label>`)}
            <label class="time-chip"><input type="radio" name="sched_time" value="custom"><span>Other…</span></label>
            <input type="time" name="sched_custom" hidden aria-label="Custom start time">
          </div>
          <p class="sched-summary" id="sched-summary" aria-live="polite"></p>
        </div>
      </fieldset>
      <label data-once>Keep the listing up for
        <select name="hours">${options(hoursOpts, 3)}</select>
        <span class="hint">Counted from the start time. It disappears after that.</span>
      </label>
      <label class="span-2">Notes <span class="opt">optional</span>
        <textarea name="notes" maxlength="500" rows="3" placeholder="Strategy, voice chat, swap terms, language…"></textarea>
      </label>
      <div class="span-2 form-actions">
        <a class="btn btn-ghost" href="#/">Cancel</a>
        <button class="btn btn-primary btn-lg">Post party</button>
      </div>
    </form>`);

  const f = $('#party-form');
  const picked = (name) => f.querySelector(`[name=${name}]:checked`)?.value;
  const scheduledStart = () => {
    const day = picked('sched_day');
    const t = picked('sched_time') === 'custom' ? f.sched_custom.value : picked('sched_time');
    if (!day || !t) return null;
    const [y, mo, d] = day.split('-').map(Number);
    const [h, mi] = t.split(':').map(Number);
    return new Date(y, mo - 1, d, h, mi);
  };
  const sync = () => {
    const isStatic = picked('ptype') === 'static';
    $$('[data-static]', f).forEach((el) => { el.hidden = !isStatic; });
    $$('[data-once]', f).forEach((el) => { el.hidden = isStatic; });
    syncWeekly(f);
    const later = picked('when') === 'later';
    $('#schedule').hidden = !later;
    const isToday = picked('sched_day') === dayKey(days[0]);
    $$('[name=sched_time]', f).forEach((i) => {
      if (i.value === 'custom') return;
      const [h, mi] = i.value.split(':').map(Number);
      const past = isToday && new Date().setHours(h, mi, 0, 0) <= Date.now();
      i.disabled = past;
      if (past) i.checked = false;
      i.closest('label').classList.toggle('past', past);
    });
    f.sched_custom.hidden = picked('sched_time') !== 'custom';
    const start = scheduledStart();
    const sum = $('#sched-summary');
    sum.classList.toggle('warn', !!start && start <= Date.now());
    sum.textContent = !start ? 'Pick a time to see when your run starts.'
      : start <= Date.now() ? 'That time has already passed. Pick a later time.'
      : `📅 ${localTime(start)} (starts ${timeUntil(start)}). Players see it in their own time zone.`;
  };
  f.addEventListener('change', sync);
  f.addEventListener('input', (e) => { if (e.target.name === 'sched_custom' || e.target.name === 'wk_custom') sync(); });
  sync();

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = f.querySelector('button.btn-primary');
    const isStatic = picked('ptype') === 'static';
    const weekly = readWeekly(f);
    if (isStatic && (!weekly.days.length || !weekly.time)) return toast('Pick the days and time your team runs.', 'error');
    const later = !isStatic && picked('when') === 'later';
    const start = later ? scheduledStart() : null;
    if (later && !start) return toast('Pick a day and a time for your run.', 'error');
    if (later && (start <= Date.now() || start > Date.now() + 7 * 24 * H - H)) {
      return toast('Pick a start time later today or within the next 6 days.', 'error');
    }
    const nest = C.nestInfo(f.querySelector('[name=kind]:checked').value);
    const base = start ? start.getTime() : Date.now();
    const expires = Math.min(base + Number(f.hours.value) * H, Date.now() + 7 * 24 * H);
    const payload = {
      title: f.title.value.trim(),
      kind: nest.id,
      dungeon: nest.name,
      difficulty: nest.diff,
      size: nest.size,
      server: C.SERVERS[0],
      leader_character_id: f.leader_character_id.value,
      min_nstg: f.min_nstg.value ? Number(f.min_nstg.value) : null,
      tags: $$('[name=tags]:checked', f).map((i) => i.value),
      roles_needed: $$('[name=roles]:checked', f).map((i) => i.value),
      auto_accept: f.querySelector('[name=join]:checked').value === 'instant',
      starts_at: start ? start.toISOString() : null,
      notes: f.notes.value.trim() || null,
      expires_at: new Date(expires).toISOString(),
    };
    if (isStatic) {
      Object.assign(payload, {
        permanent: true, schedule_days: weekly.days, schedule_time: weekly.time, starts_at: null,
        recruit_until: new Date(Date.now() + Number(f.recruit_hours.value) * H).toISOString(), expires_at: '9999-12-31T00:00:00Z',
      });
    }
    btn.disabled = true;
    try {
      const id = await store.createParty(payload);
      toast(isStatic ? 'Permanent party created! It is recruiting now.' : 'Party posted! Share the link to fill it faster.', 'ok');
      location.hash = `#/party/${id}`;
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  });
}

// ===================================================================== party
let chatCache = { id: null, html: null };

async function viewParty({ id }, current) {
  const p = await store.getParty(id);
  if (!current()) return;
  if (!p) return setHTML(view, html`<div class="panel center"><h2>Party not found</h2><p class="muted">It may have been deleted.</p><a class="btn" href="#/">Back to parties</a></div>`);

  const n = C.nestInfo(p.kind);
  const isLeader = me && me.id === p.leader_id;
  const mine = me && p.members.find((m) => m.user_id === me.id);
  const accepted = p.members.filter((m) => m.status === 'accepted');
  const pending = p.members.filter((m) => m.status === 'pending');
  const s = slots(p);
  const expired = !p.permanent && new Date(p.expires_at) <= Date.now();
  const closed = !isLive(p); // for permanent parties: not recruiting right now
  const full = s.free <= 0;
  const inParty = isLeader || mine?.status === 'accepted';
  const maxExpiry = new Date(p.created_at).getTime() + 7 * 24 * H - 60e3;
  const runs = p.permanent ? nextRuns(p.schedule_days || [], p.schedule_time, 4) : [];
  const rsvps = p.permanent && inParty ? await store.listRsvps(p.id, runs.map((r) => r.date)).catch(() => []) : [];
  if (!current()) return;

  const memberRow = (m, leader) => {
    const prof = leader ? p.leader : m.profile;
    const ch = leader ? p.leader_char : m.character;
    return html`
      <li class="member">
        ${avatar(prof)}
        <div class="who">
          <div><a href="#/u/${prof?.id}">${prof?.display_name || 'Unknown'}</a>${leader ? html` <span class="crown">${ICONS.crown}</span>` : ''}${me && prof?.id === me.id ? html` <span class="muted small">(you)</span>` : ''}
            ${hasHero(prof) ? html`<a class="room-link" href="#/room/${prof.id}" title="Visit room">🏠 ${heroTitle(prof)} Lv ${progress(prof.exp || 0).lv}</a>` : ''}</div>
          <div class="sub">${charLine(ch)}</div>
          ${inParty && prof?.discord_handle ? html`<span class="member-discord"><button class="link-btn small" data-action="copy" data-text="${prof.discord_handle}" title="Copy Discord username">${ICONS.discord} ${prof.discord_handle}</button>${discordLink(prof) ? html` <a class="link-btn small" href="${discordLink(prof)}" target="_blank" rel="noopener noreferrer nofollow">Open ↗</a>` : ''}</span>` : ''}
        </div>
        ${m?.role ? roleChip(m.role) : ''}
        ${isLeader && !leader ? html`<button class="btn btn-danger btn-sm" data-action="kick" data-user="${prof.id}" data-name="${prof.display_name}" title="Kick from party">Kick</button>` : ''}
      </li>`;
  };
  const emptySlots = Math.max(0, s.free);

  // ---- what the viewer can do ----
  let action;
  if (!me) {
    action = closed ? html`<p class="muted">This listing is closed.</p>`
      : html`<p>Want in? Log in and ${p.auto_accept ? 'join instantly' : 'send a request'}.</p>
             <button class="btn btn-primary btn-block" data-action="signin">Log in to join</button>`;
  } else if (isLeader && p.permanent) {
    const recruitOpts = [[6, '6 hours'], [24, '1 day'], [72, '3 days'], [168, '7 days']].map(([value, label]) => ({ value, label }));
    const clearedToday = p.last_cleared_at && new Date(p.last_cleared_at).toDateString() === new Date().toDateString();
    action = html`
      <p><strong>🛡 You lead this permanent party.</strong> ${pending.length ? html`<span class="badge-count">${pending.length}</span> waiting for you below.` : ''}</p>
      ${recruiting(p)
        ? html`<p class="recruit-note">📣 Recruiting in the Party Finder until ${localTime(p.recruit_until)} (${timeUntil(p.recruit_until)}).</p>
            <button class="btn btn-sm btn-block" data-action="stop-recruiting">Stop recruiting (members only)</button>`
        : html`<p class="muted small">🔒 Members only. Only your party can see this page and its chat.</p>
            <div class="recruit-row"><select id="recruit-hours" aria-label="Recruit for">${options(recruitOpts, 72)}</select>
            <button class="btn btn-primary btn-sm" data-action="recruit">📣 Recruit new members</button></div>`}
      ${accepted.length ? (clearedToday
        ? html`<p class="cleared-note">🏆 Today's run is marked as cleared.</p>`
        : html`<button class="btn btn-primary btn-block clear-btn" data-action="mark-cleared">🏆 Mark today's run cleared <small>(+${expForClear(p.kind, p.size)} EXP each)</small></button>`) : ''}
      <div class="btn-row">
        <button class="btn btn-sm" data-action="share">Copy party link</button>
        <button class="btn btn-danger btn-sm" data-action="delete-party">Disband party</button>
      </div>`;
  } else if (isLeader) {
    const canBump = !closed && new Date(p.expires_at).getTime() < maxExpiry - H;
    action = html`
      <p><strong>You lead this party.</strong> ${pending.length ? html`<span class="badge-count">${pending.length}</span> waiting for you below.` : 'Share the link to fill it faster.'}</p>
      ${p.cleared_at ? html`<p class="cleared-note">🏆 Marked as cleared ${timeAgo(p.cleared_at)}.</p>`
        : accepted.length ? html`<button class="btn btn-primary btn-block clear-btn" data-action="mark-cleared">🏆 Mark as cleared <small>(+${expForClear(p.kind, p.size)} EXP each)</small></button>
          <p class="fine">After the run: everyone in the party gets EXP for their pixel hero.</p>` : ''}
      <div class="btn-row">
        <button class="btn btn-primary btn-sm" data-action="share">Copy invite link</button>
        ${canBump ? html`<button class="btn btn-sm" data-action="bump" title="Keep it up 3 more hours">+3h</button>` : ''}
        ${p.status === 'open' ? html`<button class="btn btn-sm" data-action="close">Close listing</button>`
          : !expired ? html`<button class="btn btn-sm" data-action="reopen">Reopen</button>` : ''}
        <button class="btn btn-danger btn-sm" data-action="delete-party">Delete</button>
      </div>
      <p class="fine">Listing ${expired ? 'expired' : `hides ${timeUntil(p.expires_at)}`} (${localTime(p.expires_at)}).</p>
      <button class="btn btn-sm btn-block make-static" data-action="make-permanent" title="Keep this team together">🛡 Make this a permanent party</button>`;
  } else if (mine?.status === 'pending') {
    action = html`<p>⏳ <strong>Request sent.</strong> Waiting for ${p.leader?.display_name || 'the leader'} to accept.</p>
      <button class="btn btn-ghost btn-sm" data-action="leave">Cancel request</button>`;
  } else if (mine?.status === 'accepted') {
    action = html`<p>✅ <strong>You're in!</strong> Chat with the party below and meet in-game${p.leader_char ? html`. The leader's IGN is <strong>${p.leader_char.name}</strong>` : ''}.</p>
      <button class="btn btn-ghost btn-sm" data-action="leave">Leave party</button>`;
  } else if (mine?.status === 'declined') {
    action = html`<p class="muted">The leader declined your request this time. Plenty of other parties out there!</p>
      <button class="btn btn-ghost btn-sm" data-action="leave">Dismiss</button>`;
  } else if (closed) {
    action = html`<p class="muted">This listing is closed.</p>`;
  } else if (full) {
    action = html`<p class="muted">This party is full.</p>`;
  } else if (!profileComplete()) {
    action = gatePanel('join');
  } else {
    const ready = myChars.filter((ch) => ch.class && ch.nstg);
    const eligible = ready.filter((ch) => !p.min_nstg || ch.nstg >= p.min_nstg);
    const firstChar = eligible[0] || ready[0];
    const suggestRole = firstChar && (p.roles_needed.find((r) => C.classInfo(firstChar.class).roles.includes(r)) || '');
    action = html`
      <form id="join-form" class="stack">
        ${p.min_nstg && !eligible.length ? html`<p class="muted">This party asks for <strong>${C.nstgLabel(p.min_nstg)}</strong> or higher, and none of your characters meet that yet.</p>` : ''}
        <label>Character
          <select name="character_id" required>${options(ready.map((ch) => ({ value: ch.id, label: charLabel(ch) })), firstChar?.id)}</select>
        </label>
        <label>Role
          <select name="role">${options(C.ROLES.map((r) => r.name), suggestRole, 'Flexible')}</select>
        </label>
        ${p.auto_accept ? '' : html`<label>Message to leader <span class="opt">optional</span>
          <textarea name="message" maxlength="200" rows="2" placeholder="e.g. Saint, can heal + buff, know the mechanics"></textarea></label>`}
        <button class="btn btn-primary btn-block">${p.auto_accept ? '⚡ Join now' : 'Ask to join'}</button>
      </form>`;
  }

  setHTML(view, html`
    <a class="back" href="#/">← All parties</a>
    <section class="party-head">
      <div class="badges">
        <span class="badge">${n.diff} · ${n.size}-man</span>
        ${p.permanent ? html`<span class="badge static">🛡 Permanent party</span>${recruiting(p) ? html`<span class="badge instant">📣 Recruiting</span>` : html`<span class="badge closed">🔒 Members only</span>`}` : ''}
        ${p.auto_accept ? html`<span class="badge instant">⚡ Instant join</span>` : ''}
        ${p.permanent ? '' : p.cleared_at ? html`<span class="badge instant">🏆 Cleared</span>` : closed ? html`<span class="badge closed">${expired ? 'Expired' : 'Closed'}</span>` : html`<span class="when ${isFuture(p.starts_at) ? 'later' : 'now'}">${startLabel(p.starts_at)}</span>`}
      </div>
      <h1>${p.title}</h1>
      <p class="muted">${n.name} ${n.diff}${p.min_nstg ? ` · ${C.nstgLabel(p.min_nstg)}+` : ''}</p>
      ${(p.tags || []).length ? html`<div class="chips">${p.tags.map(tagChip)}</div>` : ''}
    </section>

    ${battleScene(p, [p.leader, ...accepted.map((m) => m.profile)].filter(Boolean))}
    ${p.permanent ? schedulePanel(p, { runs, rsvps, inParty, isLeader, members: [{ user_id: p.leader_id, profile: p.leader }, ...accepted] }) : ''}

    <div class="party-layout">
      <div class="stack-lg">
        <section class="panel">
          <div class="panel-title">
            <h2>Party</h2>${slotMeter(p)}
          </div>
          <ul class="roster">
            ${memberRow(null, true)}
            ${accepted.map((m) => memberRow(m, false))}
            ${Array.from({ length: Math.min(emptySlots, 8) }, () => html`<li class="member empty-slot"><span class="avatar md ghost">+</span><div class="who muted">Open slot${p.roles_needed.length ? ` (${p.roles_needed.join(' / ')})` : ''}</div></li>`)}
          </ul>
          ${p.notes ? html`<div class="notes"><h3>Notes from the leader</h3><p>${p.notes}</p></div>` : ''}
        </section>

        ${isLeader && pending.length ? html`
          <section class="panel highlight">
            <h2>Join requests <span class="badge-count">${pending.length}</span></h2>
            <ul class="roster">
              ${pending.map((m) => html`
                <li class="member request">
                  ${avatar(m.profile)}
                  <div class="who">
                    <div><a href="#/u/${m.profile?.id}">${m.profile?.display_name || 'Unknown'}</a> <span class="muted small">${timeAgo(m.created_at)}</span></div>
                    <div class="sub">${charLine(m.character)}</div>
                    ${m.message ? html`<p class="req-msg">“${m.message}”</p>` : ''}
                  </div>
                  ${m.role ? roleChip(m.role) : ''}
                  <div class="btn-col">
                    <button class="btn btn-primary btn-sm" data-action="accept" data-user="${m.user_id}" ${full ? raw('disabled title="Party is full"') : ''}>Accept</button>
                    <button class="btn btn-ghost btn-sm" data-action="decline" data-user="${m.user_id}">Decline</button>
                  </div>
                </li>`)}
            </ul>
          </section>` : ''}

        ${inParty ? html`
          <section class="panel chat">
            <div class="panel-title"><h2>Party chat</h2><span class="muted small">Only party members can see this</span></div>
            <div id="chat-log" class="chat-log" aria-live="polite">${chatCache.id === p.id && chatCache.html ? raw(chatCache.html) : html`<div class="loading"><span class="spinner"></span></div>`}</div>
            <form id="chat-form" class="chat-form" autocomplete="off">
              <input name="body" maxlength="500" placeholder="Message the party…" aria-label="Message" required>
              <button class="btn btn-primary">Send</button>
            </form>
          </section>`
        : me && !isLeader ? html`<section class="panel muted-panel"><h2>Party chat</h2><p class="muted">🔒 Unlocks once you're in the party.</p></section>` : ''}
      </div>

      <aside class="stack-lg">
        <section class="panel action-panel">${action}</section>
        <section class="panel">
          <h2>Leader</h2>
          <div class="leader-card">
            ${avatar(p.leader, 'lg')}
            <div>
              <a href="#/u/${p.leader?.id}"><strong>${p.leader?.display_name || 'Unknown'}</strong></a>
              ${hasHero(p.leader) ? html`<a class="room-link" href="#/room/${p.leader.id}">🏠 Visit room · Lv ${progress(p.leader.exp || 0).lv}</a>` : ''}
              <div class="sub">${charLine(p.leader_char)}</div>
            </div>
          </div>
          ${discordButtons(p.leader, 'block')}
        </section>
        <section class="panel">
          <dl class="facts">
            <dt>Nest</dt><dd>${n.name}</dd>
            <dt>Difficulty</dt><dd>${n.diff}</dd>
            <dt>Party size</dt><dd>${n.size}-man</dd>
            <dt>Min NSTG</dt><dd>${p.min_nstg ? `${C.nstgLabel(p.min_nstg)}+` : 'Any'}</dd>
            <dt>Category</dt><dd>${(p.tags || []).join(', ') || 'None'}</dd>
            <dt>Server</dt><dd>${p.server}</dd>
            <dt>${p.permanent ? 'Schedule' : 'Starts'}</dt><dd>${p.permanent ? describeWeekly(p.schedule_days, p.schedule_time) : p.starts_at ? localTime(p.starts_at) : 'Now'}</dd>
            <dt>Posted</dt><dd>${timeAgo(p.created_at)}</dd>
          </dl>
          ${isFuture(p.starts_at) && !closed ? html`
            <div class="cal-actions">
              <a class="btn btn-sm" href="${googleCalendarUrl(p)}" target="_blank" rel="noopener">📅 Google Calendar</a>
              <button class="btn btn-sm" data-action="ics">📅 Phone / Outlook (.ics)</button>
            </div>` : ''}
          ${!isLeader ? html`<button class="btn btn-ghost btn-sm btn-block" data-action="share">Copy link to this party</button>` : ''}
        </section>
      </aside>
    </div>`);

  const sf = $('#schedule-form');
  if (sf) {
    const resync = () => syncWeekly(sf, 'es');
    resync();
    sf.addEventListener('change', resync);
    sf.addEventListener('input', resync);
    sf.addEventListener('submit', async (e) => {
      e.preventDefault();
      const w = readWeekly(sf, 'es');
      if (!w.days.length || !w.time) return toast('Pick the days and a time.', 'error');
      try { await store.saveSchedule(p.id, w.days, w.time); toast('Schedule saved', 'ok'); render(); } catch (err) { toast(err.message, 'error'); }
    });
  }

  $('#join-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const ch = myChars.find((x) => x.id === f.character_id.value);
    if (!ch) return toast('Pick one of your characters.', 'error');
    if (p.min_nstg && (ch.nstg || 0) < p.min_nstg) return toast(`${ch.name} is ${C.nstgLabel(ch.nstg)}; this party needs ${C.nstgLabel(p.min_nstg)} or higher.`, 'error');
    const btn = f.querySelector('button');
    btn.disabled = true;
    try {
      await store.joinParty(p.id, { character_id: f.character_id.value, role: f.role.value, message: f.message?.value.trim(), instant: p.auto_accept });
      toast(p.auto_accept ? "You're in! Say hi in the party chat." : 'Request sent! You\'ll see it here when the leader answers.', 'ok');
      render();
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  });

  if (inParty) {
    loadChat(p.id);
    $('#chat-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const input = e.currentTarget.body;
      const body = input.value.trim();
      if (!body) return;
      input.value = '';
      try { await store.sendMessage(p.id, body); await loadChat(p.id, true); }
      catch (err) { input.value = body; toast(err.message, 'error'); }
      input.focus();
    });
  }
}

async function loadChat(partyId, forceBottom = false) {
  const log = $('#chat-log');
  if (!log) return;
  let msgs;
  try { msgs = await store.listMessages(partyId); } catch (e) { return toast(e.message, 'error'); }
  const nearBottom = forceBottom || chatCache.id !== partyId || log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  let prev = null;
  const content = msgs.length ? html`${msgs.map((m) => {
    const same = prev && prev.user_id === m.user_id && new Date(m.created_at) - new Date(prev.created_at) < 5 * 60e3;
    prev = m;
    const own = me && m.user_id === me.id;
    return html`<div class="msg ${own ? 'own' : ''} ${same ? 'cont' : ''}">
      ${same ? html`<span class="avatar sm spacer"></span>` : avatar(m.author, 'sm')}
      <div class="bubble">
        ${same ? '' : html`<div class="msg-head"><strong>${own ? 'You' : m.author?.display_name || 'Unknown'}</strong> <time title="${localTime(m.created_at)}">${timeAgo(m.created_at)}</time></div>`}
        <div class="msg-body">${m.body}</div>
      </div>
    </div>`;
  })}` : html`<p class="chat-empty muted">No messages yet. Say hi 👋</p>`;
  chatCache = { id: partyId, html: content.s };
  setHTML(log, content);
  if (nearBottom) log.scrollTop = log.scrollHeight;
}

// ================================================================== profile
async function viewMe({ welcome }, current) {
  if (!me) return setHTML(view, signInPanel('Log in to set up your profile.'));
  const [profile, chars, activity] = await Promise.all([store.getProfile(me.id), store.listCharacters(me.id), store.myActivity()]);
  if (!current()) return;
  myProfile = profile; myChars = chars;
  renderHeader();
  const statusOf = (p) => (p.status !== 'open' ? 'Closed' : new Date(p.expires_at) <= Date.now() ? 'Expired' : 'Open');
  const hasChar = chars.some((c) => c.class && c.nstg);

  setHTML(view, html`
    ${welcome || !profileComplete() ? html`<section class="panel welcome">
      <h2>Welcome to ${C.SITE_NAME}! 🎉</h2>
      <p>${viaDiscord()
        ? html`Your Discord username and link come from your Discord login. One quick step before you can join or post a party: <strong>add your character</strong> with IGN, class and NSTG.`
        : html`Before you can join or post a party: <strong>1)</strong> create your pixel hero, <strong>2)</strong> add your Discord username and Discord link so your party can reach you, <strong>3)</strong> add your character with IGN, class and NSTG.`} Then try <a href="#/">Quick Match</a>.</p>
      <p class="small">${hasHero(profile) ? '✅' : html`<a href="#/hero">⬜ Create your pixel hero</a>`} &nbsp; ${hasDiscord(profile) ? '✅' : '⬜'} Discord username + link &nbsp; ${hasChar ? '✅' : '⬜'} Character with class + NSTG</p>
    </section>` : ''}
    <h1>My profile</h1>
    ${hasHero(profile) ? html`
      <section class="panel hero-summary">
        ${heroSlot(profile, { cls: 'hero-summary-canvas' })}
        <div class="hero-summary-text">
          <strong>${heroTitle(profile)} · Lv ${progress(profile.exp || 0).lv}</strong>
          <div class="exp-bar"><i style="width:${progress(profile.exp || 0).pct}%"></i></div>
          <span class="muted small">${profile.exp || 0} EXP · ${profile.clears || 0} clears${progress(profile.exp || 0).lv >= SPEC_LEVEL && !profile.avatar_spec ? ' · 🎉 Specialization unlocked!' : ''}</span>
        </div>
        <div class="btn-col"><a class="btn btn-primary btn-sm" href="#/room/me">🏠 My room</a><a class="btn btn-sm" href="#/hero">🎨 Edit hero</a></div>
      </section>` : html`
      <section class="panel hero-summary empty">
        <p><strong>Create your pixel hero.</strong> It's required before you can join or post a party, and it levels up as you clear nests.</p>
        <a class="btn btn-primary" href="#/hero">🎨 Create my hero</a>
      </section>`}
    <div class="two-col">
      <form id="profile-form" class="panel stack" autocomplete="off">
        <div class="leader-card">
          ${avatar(profile, 'lg')}
          <div><strong>${profile?.display_name}</strong>
            <div class="muted small">${viaDiscord() ? 'Signed in with Discord' : 'Username account'} · ${C.SERVERS[0]}</div></div>
        </div>
        ${viaDiscord() ? html`
          <dl class="facts discord-facts">
            <dt>Discord username</dt><dd>${profile?.discord_handle || 'Not set yet'}</dd>
            <dt>Discord link</dt><dd>${discordLink(profile) ? html`<a href="${discordLink(profile)}" target="_blank" rel="noopener noreferrer nofollow">Open ↗</a>` : 'Not set yet'}</dd>
          </dl>
          <p class="hint">Filled in from your Discord account and refreshed every time you log in. To change them, change them in Discord, then log out and back in.</p>`
        : html`
          <label>Discord username <span class="opt">required · public</span>
            <input name="discord_handle" required maxlength="40" value="${profile?.discord_handle || ''}" placeholder="e.g. kaizer_88" autocapitalize="none" spellcheck="false">
          </label>
          <label>Discord link <span class="opt">required · public</span>
            <input name="discord_link" type="url" required maxlength="200" value="${profile?.discord_link || ''}" placeholder="https://discord.com/users/123456789012345678">
            <span class="hint">Your Discord profile link. In Discord: <strong>Settings → Advanced → turn on Developer Mode</strong>, then open your profile, tap <strong>⋯</strong> and <strong>Copy User ID</strong>. Your link is <code>https://discord.com/users/</code> followed by that number. A <code>discord.gg</code> invite also works.</span>
          </label>`}
        <label>About you <span class="opt">optional</span>
          <textarea name="bio" maxlength="300" rows="3" placeholder="Play times, language, what you like to run…">${profile?.bio || ''}</textarea>
        </label>
        <button class="btn btn-primary">Save profile</button>
      </form>

      <section class="panel stack">
        <h2>My characters</h2>
        ${chars.length ? html`<ul class="char-list">${chars.map((c) => html`
          <li><div><strong>${c.name}</strong><div class="sub">${classChip(c.class)} ${c.nstg ? nstgBadge(c.nstg) : html`<span class="muted small">NSTG missing, delete and re-add</span>`}</div></div>
          <button class="btn btn-ghost btn-sm" data-action="delete-char" data-id="${c.id}" aria-label="Delete ${c.name}">Delete</button></li>`)}</ul>`
        : html`<p class="muted">No characters yet. Add your main so leaders know what you play.</p>`}
        <form id="char-form" class="char-form">
          <label>In-game name (IGN)
            <input name="name" required maxlength="24" placeholder="e.g. Lunaria">
          </label>
          <label>Class
            <select name="class" required>${classOptions('')}</select>
          </label>
          <label>NSTG
            <select name="nstg" required>${options(nstgOptions(), '', 'Choose NSTG…')}</select>
          </label>
          <button class="btn btn-primary">Add character</button>
        </form>
      </section>
    </div>

    <div class="two-col">
      <section class="panel">
        <h2>Parties I lead</h2>
        ${activity.hosting.length ? html`<ul class="activity">${activity.hosting.map((p) => {
          const pend = p.members.filter((m) => m.status === 'pending').length;
          return html`<li><a href="#/party/${p.id}">${p.title}</a>
            ${pend && statusOf(p) === 'Open' ? html`<span class="badge-count" title="Requests waiting">${pend}</span>` : ''}
            <span class="status ${statusOf(p).toLowerCase()}">${statusOf(p)}</span></li>`;
        })}</ul>` : html`<p class="muted">None yet. <a href="#/new">Post a party</a></p>`}
      </section>
      <section class="panel">
        <h2>Parties I joined</h2>
        ${activity.joined.length ? html`<ul class="activity">${activity.joined.map((j) => html`
          <li><a href="#/party/${j.party.id}">${j.party.title}</a>
          <span class="status ${j.status}">${j.status === 'accepted' ? 'In party' : j.status === 'pending' ? 'Waiting' : 'Declined'}</span></li>`)}</ul>`
        : html`<p class="muted">None yet. <a href="#/">Find a party</a></p>`}
      </section>
    </div>

    <section class="panel danger-zone">
      <h2>Delete account</h2>
      <p class="muted">Removes your profile, characters, parties and messages for good.</p>
      <button class="btn btn-danger btn-sm" data-action="delete-account">Delete my account</button>
    </section>`);

  $('#profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      const patch = { server: C.SERVERS[0], bio: f.bio.value.trim() || null };
      if (!viaDiscord()) {
        const link = f.discord_link.value.trim();
        if (!DISCORD_LINK.test(link)) return toast('The Discord link must start with https://discord.com/ or https://discord.gg/', 'error');
        Object.assign(patch, { discord_handle: f.discord_handle.value.trim().replace(/^@/, ''), discord_link: link });
      }
      myProfile = await store.saveProfile(patch);
      toast(profileComplete() ? 'Profile saved. You can join and post parties now!' : 'Profile saved. Now add your character.', 'ok');
      renderHeader();
      if (route.welcome) { history.replaceState(null, '', '#/me'); route = parseRoute(); }
      render();
    } catch (err) { toast(err.message, 'error'); }
  });
  $('#char-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    try {
      await store.addCharacter({ name: f.name.value.trim(), class: f.class.value, nstg: Number(f.nstg.value) });
      myChars = await store.listCharacters(me.id);
      toast(profileComplete() ? 'Character added. You can join and post parties now!' : 'Character added. Now save your Discord username and link.', 'ok');
      f.reset();
      render();
    } catch (err) { toast(err.message, 'error'); }
  });
}

async function viewUser({ id }, current) {
  const [profile, chars] = await Promise.all([store.getProfile(id), store.listCharacters(id)]);
  if (!current()) return;
  if (!profile) return setHTML(view, html`<div class="panel center"><h2>Player not found</h2><a class="btn" href="#/">Back</a></div>`);
  setHTML(view, html`
    <a class="back" href="javascript:history.back()">← Back</a>
    <section class="panel profile-card">
      <div class="leader-card">${avatar(profile, 'xl')}
        <div><h1>${profile.display_name}</h1>
          <div class="muted">${profile.server || C.SERVERS[0]} · joined ${timeAgo(profile.created_at)}</div></div>
      </div>
      ${profile.bio ? html`<p>${profile.bio}</p>` : ''}
      ${discordButtons(profile)}
      ${hasHero(profile) ? html`<p><a class="btn btn-sm" href="#/room/${profile.id}">🏠 Visit ${profile.display_name}'s room · ${heroTitle(profile)} Lv ${progress(profile.exp || 0).lv}</a></p>` : ''}
      <h2>Characters</h2>
      ${chars.length ? html`<ul class="char-list">${chars.map((c) => html`<li><div><strong>${c.name}</strong><div class="sub">${classChip(c.class)} ${nstgBadge(c.nstg)}</div></div></li>`)}</ul>`
      : html`<p class="muted">No characters added yet.</p>`}
    </section>`);
}

// ============================================================ schedule panel
// Weekly schedule of a permanent party: next runs, RSVPs, calendar, editing.
function schedulePanel(p, { runs, rsvps, inParty, isLeader, members }) {
  const google = inParty ? weeklyGoogleUrl(p, runDetails(p)) : null;
  const nameOf = (uid) => members.find((m) => m.user_id === uid)?.profile?.display_name || 'Member';
  return html`
    <section class="panel schedule-panel">
      <div class="panel-title"><h2>📅 Weekly schedule</h2><span class="schedule-rule">${describeWeekly(p.schedule_days, p.schedule_time)}</span></div>
      ${runs.length ? html`<ol class="run-list">${runs.map((r, i) => {
        const t = bothTimes(r.at);
        const day = rsvps.filter((x) => x.run_date === r.date);
        const mineR = day.find((x) => x.user_id === me?.id)?.status;
        const going = day.filter((x) => x.status === 'going');
        const maybe = day.filter((x) => x.status === 'maybe');
        const no = day.filter((x) => x.status === 'no');
        const silent = members.filter((m) => !day.some((x) => x.user_id === m.user_id));
        return html`<li class="run ${i === 0 ? 'next' : ''}">
          <div class="run-when">
            ${i === 0 ? html`<span class="run-tag">Next run</span>` : ''}
            <strong>${t.server}</strong>
            ${t.local ? html`<small>${t.local}</small>` : ''}
            <span class="run-count">${timeUntil(r.at.toISOString())}</span>
          </div>
          ${inParty ? html`
            <div class="rsvp" role="group" aria-label="Your reply for ${t.server}">
              ${[['going', '✅ Going'], ['maybe', '🤔 Maybe'], ['no', "❌ Can't"]].map(([v, l]) => html`<button type="button" class="rsvp-btn ${mineR === v ? 'on' : ''} rsvp-${v}" data-action="rsvp" data-date="${r.date}" data-status="${v}" aria-pressed="${mineR === v}">${l}</button>`)}
            </div>
            <div class="rsvp-who">
              <span class="ok" title="${going.map((x) => nameOf(x.user_id)).join(', ')}">✅ ${going.length}</span>
              <span title="${maybe.map((x) => nameOf(x.user_id)).join(', ')}">🤔 ${maybe.length}</span>
              <span title="${no.map((x) => nameOf(x.user_id)).join(', ')}">❌ ${no.length}</span>
              <span class="muted" title="${silent.map((m) => m.profile?.display_name || 'Member').join(', ')}">· ${silent.length} no reply</span>
            </div>` : ''}
        </li>`;
      })}</ol>` : html`<p class="muted">No weekly schedule yet.${isLeader ? ' Set one below.' : ''}</p>`}
      ${google ? html`<div class="cal-actions"><a class="btn btn-sm" href="${google}" target="_blank" rel="noopener">📅 Add weekly to Google Calendar</a><button class="btn btn-sm" data-action="ics-weekly">📅 Phone / Outlook (.ics)</button></div>` : ''}
      ${isLeader ? html`<details class="edit-schedule" ${runs.length ? '' : raw('open')}><summary>✏️ Edit schedule</summary>
        <form id="schedule-form" class="stack">${weeklyBuilder(p.schedule_days || [], p.schedule_time, 'es')}<button class="btn btn-primary btn-sm">Save schedule</button></form></details>` : ''}
    </section>`;
}

// ================================================================ my parties
function teamCard(p, i = 0) {
  const n = C.nestInfo(p.kind);
  const accepted = (p.members || []).filter((m) => m.status === 'accepted');
  const pendingN = (p.members || []).filter((m) => m.status === 'pending').length;
  const crew = [p.leader, ...accepted.map((m) => m.profile)].filter(Boolean);
  const next = nextRuns(p.schedule_days || [], p.schedule_time, 1)[0];
  const lead = me && p.leader_id === me.id;
  return html`
    <a class="card team-card" href="#/party/${p.id}" style="--i:${Math.min(i, 12)}">
      ${cardArt(n)}
      <div class="card-top">
        <span class="badge static">🛡 Permanent</span>
        ${recruiting(p) ? html`<span class="badge instant">📣 Recruiting</span>` : html`<span class="badge closed">🔒 Members only</span>`}
        ${lead && pendingN ? html`<span class="badge-count" title="Join requests waiting">${pendingN}</span>` : ''}
      </div>
      <h3>${p.title}</h3>
      <div class="meta"><strong>${n.label}</strong><span class="meta-line">📅 ${describeWeekly(p.schedule_days, p.schedule_time)}</span></div>
      ${next ? html`<div class="next-run">⏰ Next run ${timeUntil(next.at.toISOString())} · ${bothTimes(next.at).server}</div>` : ''}
      <div class="crew">${crew.slice(0, 8).map((h) => html`<span class="crew-member" title="${h.display_name}">${heroSlot(h, { cls: 'crew-canvas', still: true })}</span>`)}
        <span class="muted small">${crew.length}/${p.size}${lead ? ' · you lead' : ''}</span></div>
    </a>`;
}

async function viewMyParties(_r, current) {
  if (!me) return setHTML(view, signInPanel('Log in to see your parties.'));
  const list = await store.listMyParties();
  if (!current()) return;
  const statics = list.filter((p) => p.permanent);
  const live = list.filter((p) => !p.permanent && isLive(p));
  const past = list.filter((p) => !p.permanent && !isLive(p)).slice(0, 10);
  setHTML(view, html`
    <section class="page-head">
      <div>
        <span class="hero-kicker">My Parties</span>
        <h1>Your teams &amp; runs</h1>
        <p class="muted">Permanent parties are your static teams: private to members, with a weekly schedule. Reopen recruiting whenever you need someone new.</p>
      </div>
      <div class="btn-row"><a class="btn btn-primary" href="#/new?permanent">🛡 New permanent party</a><a class="btn" href="#/new">⚔️ One-time run</a></div>
    </section>
    <h2 class="section-title">🛡 Permanent parties <span class="count-pill">${statics.length}</span></h2>
    ${statics.length ? html`<div class="grid">${statics.map((p, i) => teamCard(p, i))}</div>`
      : html`<div class="empty small"><h3>No permanent party yet</h3><p class="muted">Create one for your weekly team, or turn a finished run into one with "Make this a permanent party".</p></div>`}
    <h2 class="section-title">⚔️ Active posts <span class="count-pill">${live.length}</span></h2>
    ${live.length ? html`<div class="grid">${live.map((p, i) => partyCard(p, i))}</div>`
      : html`<div class="empty small"><p class="muted">No active posts. <a href="#/">Find a party</a> or <a href="#/new">post one</a>.</p></div>`}
    ${past.length ? html`<h2 class="section-title">🕘 Past runs</h2>
      <ul class="activity panel">${past.map((p) => html`<li><a href="#/party/${p.id}">${p.title}</a><span class="muted small">${C.nestInfo(p.kind).label}</span><span class="status ${p.cleared_at ? 'open' : 'closed'}">${p.cleared_at ? '🏆 Cleared' : 'Ended'}</span></li>`)}</ul>` : ''}`);
}

// ================================================================== services
let servicesCache = [];
let svcFilters = { q: '', kind: '', nest: '' };

async function viewServices(_r, current) {
  const list = await store.listServices();
  if (!current()) return;
  servicesCache = list;
  setHTML(view, html`
    <section class="page-head">
      <div>
        <span class="hero-kicker">Marketplace</span>
        <h1>Services</h1>
        <p class="muted">Carries, swap carries, coaching and more from ${C.SERVERS[0]} players. Contact sellers on Discord. Keep trades in-game: real-money trading can break the game's rules.</p>
      </div>
      <button class="btn btn-primary btn-lg" data-action="new-service">＋ Offer a service</button>
    </section>
    <form class="filters" id="svc-filters" role="search">
      <input type="search" name="q" placeholder="Search services…" value="${svcFilters.q}" aria-label="Search services">
      <select name="kind" aria-label="Type">${options(C.SERVICE_KINDS.map((k) => ({ value: k.id, label: `${k.icon} ${k.label}` })), svcFilters.kind, 'All types')}</select>
      <select name="nest" aria-label="Nest">${options(C.NESTS.map((n) => ({ value: n.id, label: `${n.name} ${n.diff}` })), svcFilters.nest, 'All nests')}</select>
    </form>
    <p class="result-count muted" id="svc-count"></p>
    <div class="grid" id="svc-grid"></div>`);
  renderServiceList();
  $('#svc-filters').addEventListener('input', (e) => {
    const f = e.currentTarget;
    svcFilters = { q: f.q.value, kind: f.kind.value, nest: f.nest.value };
    renderServiceList();
  });
  $('#svc-filters').addEventListener('submit', (e) => e.preventDefault());
}

function renderServiceList() {
  const grid = $('#svc-grid');
  if (!grid) return;
  const q = svcFilters.q.trim().toLowerCase();
  const list = servicesCache.filter((x) => (!svcFilters.kind || x.kind === svcFilters.kind) && (!svcFilters.nest || x.nest_kind === svcFilters.nest)
    && (!q || [x.title, x.details, x.price, x.seller?.display_name].some((v) => v && v.toLowerCase().includes(q))));
  setHTML($('#svc-count'), html`${list.length} service${list.length === 1 ? '' : 's'}`);
  stopSprites(grid);
  setHTML(grid, list.length ? list.map((x, i) => serviceCard(x, i)) : html`
    <div class="empty"><div class="empty-art">💰</div><h3>No services yet</h3><p class="muted">Offer a carry, swap or coaching session and players will find you.</p>
    <button class="btn btn-primary" data-action="new-service">＋ Offer a service</button></div>`);
  mountSprites(grid);
}

function serviceCard(x, i = 0) {
  const k = C.serviceKind(x.kind);
  const own = me && x.seller_id === me.id;
  const seller = x.seller || {};
  return html`
    <article class="card service-card ${own ? 'mine' : ''}" style="--i:${Math.min(i, 12)}">
      ${x.nest_kind ? cardArt(C.nestInfo(x.nest_kind)) : html`<div class="card-art svc-art" style="--a:#3a5a8c;--b:#141c33"><span class="svc-icon" aria-hidden="true">${k.icon}</span><span class="card-art-name">${k.label}</span></div>`}
      <div class="card-top">
        <span class="badge">${k.icon} ${k.label}</span>
        <span class="price-pill" title="Price">${x.price || 'Ask seller'}</span>
      </div>
      ${x.nest_kind ? html`<div class="meta"><strong>${C.nestInfo(x.nest_kind).label}</strong></div>` : ''}
      <h3><a class="svc-link" href="#/service/${x.id}">${x.title}</a></h3>
      ${x.details ? html`<p class="svc-details">${x.details}</p>` : ''}
      <div class="card-foot">
        <a class="leader" href="#/u/${seller.id}">${hasHero(seller) ? heroSlot(seller, { cls: 'seller-canvas', still: true }) : avatar(seller, 'sm')}<span>${seller.display_name || 'Seller'}${hasHero(seller) ? ` · Lv ${progress(seller.exp || 0).lv}` : ''}</span></a>
        <span class="muted small">${timeAgo(x.bumped_at || x.created_at)}</span>
      </div>
      <a class="btn btn-primary btn-sm btn-block" href="#/service/${x.id}">${own ? '💬 Open inbox' : '💬 Chat with seller'}</a>
      ${own ? html`<div class="btn-row svc-own">
          <button class="btn btn-sm" data-action="svc-bump" data-id="${x.id}">⬆️ Bump</button>
          <button class="btn btn-sm" data-action="svc-close" data-id="${x.id}">Close</button>
          <button class="btn btn-danger btn-sm" data-action="svc-delete" data-id="${x.id}">Delete</button></div>`
        : discordButtons(seller, 'block')}
    </article>`;
}

function openServiceForm() {
  if (!me) return openSignIn('Log in to offer a service.');
  if (!profileComplete()) { toast('Finish your profile first (hero, Discord and a character).', 'error'); location.hash = hasHero(myProfile) ? '#/me?welcome' : '#/hero'; return; }
  openModal(html`
    <button class="modal-x" data-action="close-modal" aria-label="Close">×</button>
    <h2>Offer a service</h2>
    <form id="svc-form" class="stack" autocomplete="off">
      <label>Type <select name="kind" required>${options(C.SERVICE_KINDS.map((k) => ({ value: k.id, label: `${k.icon} ${k.label}` })), 'carry')}</select></label>
      <label>Nest <span class="opt">optional</span> <select name="nest_kind">${options(C.NESTS.map((n) => ({ value: n.id, label: `${n.name} ${n.diff}` })), '', 'Any / not nest-specific')}</select></label>
      <label>Title <input name="title" required minlength="3" maxlength="80" placeholder="e.g. Gold DN HC carry, guaranteed clear"></label>
      <label>Price <span class="opt">optional</span> <input name="price" maxlength="40" placeholder="e.g. 80M gold · Swap · Free"></label>
      <label>Details <span class="opt">optional</span> <textarea name="details" maxlength="600" rows="3" placeholder="What's included, your schedule, requirements…"></textarea></label>
      <p class="fine">Listings stay up for 14 days (bump to refresh). Buyers contact you on Discord: ${myProfile?.discord_handle || 'set it in your profile'}.</p>
      <button class="btn btn-primary btn-block">Post service</button>
    </form>`);
  $('#svc-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.currentTarget;
    const btn = f.querySelector('button.btn-primary');
    btn.disabled = true;
    try {
      await store.createService({ kind: f.kind.value, nest_kind: f.nest_kind.value || null, title: f.title.value.trim(), price: f.price.value.trim() || null, details: f.details.value.trim() || null });
      closeModal();
      toast('Service posted! 💰', 'ok');
      if (route.name === 'services') render(); else location.hash = '#/services';
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  });
}

// ============================================================ service detail
let svcThreadId = null;     // conversation shown on the service page
let svcThreadPick = {};     // seller: which buyer's conversation is open, per service
let svcOtherName = 'Them';  // name of the other person in the open conversation

async function viewService({ id }, current) {
  const x = await store.getService(id);
  if (!current()) return;
  if (!x) return setHTML(view, html`<div class="panel center"><h2>Service not found</h2><p class="muted">It may have been removed.</p><a class="btn" href="#/services">Back to services</a></div>`);
  const k = C.serviceKind(x.kind);
  const own = me && x.seller_id === me.id;
  const seller = x.seller || {};
  let threads = [];
  let thread = null;
  if (me && own) {
    threads = await store.listThreads(x.id).catch(() => []);
    thread = threads.find((t) => t.id === svcThreadPick[x.id]) || threads[0] || null;
  } else if (me) {
    thread = await store.myThread(x.id).catch(() => null);
  }
  if (!current()) return;
  svcThreadId = thread?.id || null;
  svcOtherName = (own ? thread?.buyer?.display_name : seller.display_name) || 'Them';
  const closed = x.status !== 'open' || new Date(x.expires_at) <= Date.now();

  const chatBox = !me
    ? html`<p class="muted">Log in to chat privately with ${seller.display_name || 'the seller'}.</p><button class="btn btn-primary btn-block" data-action="signin">Log in to chat</button>`
    : own && !threads.length
      ? html`<p class="muted">No messages yet. When players message you about this listing, their conversations show up here. Only you and that player can read each one.</p>`
      : html`
        ${own ? html`<div class="inbox" role="tablist" aria-label="Conversations">${threads.map((t) => html`
          <button type="button" class="inbox-item ${t.id === thread?.id ? 'on' : ''}" data-action="svc-thread" data-id="${t.id}" data-service="${x.id}" role="tab" aria-selected="${t.id === thread?.id}">
            ${avatar(t.buyer, 'sm')}<span>${t.buyer?.display_name || 'Player'}</span><small>${timeAgo(t.last_at)}</small></button>`)}</div>` : ''}
        <div id="svc-log" class="chat-log svc-log" aria-live="polite">${thread ? html`<div class="loading"><span class="spinner"></span></div>`
          : html`<p class="chat-empty muted">Say hi to ${seller.display_name || 'the seller'}! Ask about times, price or swap terms. Only you two can read this chat.</p>`}</div>
        ${closed && !own ? html`<p class="muted small">This listing is closed, but you can still finish your conversation.</p>` : ''}
        ${!closed || thread ? html`<form id="svc-chat-form" class="chat-form" autocomplete="off">
          <input name="body" maxlength="500" placeholder="${own ? `Reply to ${thread?.buyer?.display_name || 'buyer'}…` : `Message ${seller.display_name || 'seller'}…`}" aria-label="Message" required>
          <button class="btn btn-primary">Send</button></form>` : ''}`;

  setHTML(view, html`
    <a class="back" href="#/services">← All services</a>
    <div class="service-layout">
      <article class="panel service-detail">
        ${x.nest_kind ? cardArt(C.nestInfo(x.nest_kind)) : html`<div class="card-art svc-art" style="--a:#3a5a8c;--b:#141c33"><span class="svc-icon" aria-hidden="true">${k.icon}</span><span class="card-art-name">${k.label}</span></div>`}
        <div class="card-top">
          <span class="badge">${k.icon} ${k.label}</span>
          ${closed ? html`<span class="badge closed">Closed</span>` : ''}
          <span class="price-pill">${x.price || 'Ask seller'}</span>
        </div>
        ${x.nest_kind ? html`<div class="meta"><strong>${C.nestInfo(x.nest_kind).label}</strong></div>` : ''}
        <h1 class="service-title">${x.title}</h1>
        ${x.details ? html`<p class="service-details">${x.details}</p>` : ''}
        <div class="leader-card">
          ${hasHero(seller) ? heroSlot(seller, { cls: 'seller-big-canvas' }) : avatar(seller, 'lg')}
          <div><a href="#/u/${seller.id}"><strong>${seller.display_name || 'Seller'}</strong></a>
            <div class="muted small">${hasHero(seller) ? `${heroTitle(seller)} · Lv ${progress(seller.exp || 0).lv} · ` : ''}posted ${timeAgo(x.created_at)}</div>
            ${hasHero(seller) ? html`<a class="room-link" href="#/room/${seller.id}">🏠 Visit room</a>` : ''}</div>
        </div>
        ${own ? html`<div class="btn-row">
            <button class="btn btn-sm" data-action="svc-bump" data-id="${x.id}">⬆️ Bump</button>
            ${closed ? '' : html`<button class="btn btn-sm" data-action="svc-close" data-id="${x.id}">Close</button>`}
            <button class="btn btn-danger btn-sm" data-action="svc-delete" data-id="${x.id}">Delete</button></div>`
          : discordButtons(seller, 'block')}
        <p class="fine">Keep trades in-game. Real-money trading can break the game's rules.</p>
      </article>
      <section class="panel svc-chat">
        <div class="panel-title"><h2>💬 ${own ? 'Inbox' : 'Private chat'}</h2><span class="muted small">${own ? `${threads.length} conversation${threads.length === 1 ? '' : 's'}` : 'Only you and the seller'}</span></div>
        ${chatBox}
      </section>
    </div>`);

  if (thread) loadSvcChat(thread.id, true);
  $('#svc-chat-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = e.currentTarget.body;
    const body = input.value.trim();
    if (!body) return;
    input.value = '';
    try {
      let tid = svcThreadId;
      if (!tid) { const t = await store.startThread(x); tid = t.id; svcThreadId = tid; }
      await store.sendServiceMessage(tid, body);
      await loadSvcChat(tid, true);
    } catch (err) { input.value = body; toast(err.message, 'error'); }
    input.focus();
  });
}

async function loadSvcChat(threadId, forceBottom = false) {
  const log = $('#svc-log');
  if (!log || !threadId) return;
  let msgs;
  try { msgs = await store.listServiceMessages(threadId); } catch (e) { return toast(e.message, 'error'); }
  const nearBottom = forceBottom || log.scrollHeight - log.scrollTop - log.clientHeight < 60;
  setHTML(log, msgs.length ? msgs.map((m) => {
    const ownMsg = me && m.sender_id === me.id;
    return html`<div class="msg ${ownMsg ? 'own' : ''}"><div class="bubble">
      <div class="msg-head"><strong>${ownMsg ? 'You' : svcOtherName}</strong> <time title="${localTime(m.created_at)}">${timeAgo(m.created_at)}</time></div>
      <div class="msg-body">${m.body}</div></div></div>`;
  }) : html`<p class="chat-empty muted">No messages yet. Say hi 👋</p>`);
  if (nearBottom) log.scrollTop = log.scrollHeight;
}

// =================================================================== actions
const ACTIONS = {
  'close-modal': (_d, el, e) => { if (e.target === el) closeModal(); },
  signin: () => openSignIn(),
  'hero-menu': () => toggleHeroMenu(),
  'mark-cleared': async () => {
    const p = await store.getParty(route.id);
    const xp = expForClear(p.kind, p.size);
    if (!confirm(`Mark this run as cleared? Everyone in the party gets +${xp} EXP. This can't be undone.`)) return;
    const before = levelFor(myProfile?.exp || 0);
    const n = await store.markCleared(route.id);
    myProfile = await store.getProfile(me.id);
    const after = levelFor(myProfile?.exp || 0);
    toast(`🏆 Cleared! ${n} player${n === 1 ? '' : 's'} got +${xp} EXP.`, 'ok');
    if (after > before) setTimeout(() => toast(after >= SPEC_LEVEL && !myProfile.avatar_spec ? `⬆️ Lv ${after}! Choose your specialization in your room.` : `⬆️ Level up! You're Lv ${after}.`, 'ok'), 900);
    render();
  },
  provider: (d) => store.signIn(d.provider),
  signout: async () => { await store.signOut(); me = null; await loadMe(); toast('Logged out'); location.hash = '#/'; render(); },
  share: () => copyText(location.href),
  ics: async () => { const p = await store.getParty(route.id); if (p?.starts_at) downloadIcs(p); },
  copy: (d) => copyText(d.text),
  'clear-match': () => { filters.match = null; sessionStorage.setItem('dnpals-filters', JSON.stringify(filters)); render(); },
  accept: async (d) => { await store.setMemberStatus(route.id, d.user, 'accepted'); toast('Player accepted', 'ok'); await refreshBadge(); render(); },
  decline: async (d) => { await store.setMemberStatus(route.id, d.user, 'declined'); await refreshBadge(); render(); },
  kick: async (d) => { if (!confirm(`Kick ${d.name || 'this player'} from the party?`)) return; await store.removeMember(route.id, d.user); toast(`${d.name || 'Player'} was kicked`); render(); },
  recruit: async () => {
    const hours = Number($('#recruit-hours')?.value || 72);
    await store.setRecruiting(route.id, hours);
    toast('📣 Recruiting! Your party is back in the Party Finder.', 'ok'); render();
  },
  'stop-recruiting': async () => { await store.setRecruiting(route.id, 0); toast('🔒 Members only again'); render(); },
  'make-permanent': async () => {
    if (!confirm('Make this a permanent party?\n\n• It never expires and keeps its chat\n• Only members can see it\n• You can reopen recruiting any time\n\nYou can set the weekly schedule next.')) return;
    const p = await store.getParty(route.id);
    const at = p.starts_at ? new Date(new Date(p.starts_at).getTime() + 8 * H) : null; // GMT+8
    const days = at ? [at.getUTCDay()] : [6, 0];
    const time = at ? `${String(at.getUTCHours()).padStart(2, '0')}:${String(at.getUTCMinutes()).padStart(2, '0')}` : '21:00';
    await store.makePermanent(route.id, { days, time });
    toast('🛡 Permanent party! Check the weekly schedule.', 'ok'); render();
  },
  rsvp: async (d) => { await store.rsvp(route.id, d.date, d.status); render(); },
  'ics-weekly': async () => {
    const p = await store.getParty(route.id);
    const ics = weeklyIcs(p, runDetails(p));
    if (ics) downloadText('dnpals-weekly.ics', ics);
  },
  'new-service': () => openServiceForm(),
  'svc-thread': (d) => { svcThreadPick[d.service] = d.id; render(); },
  'svc-bump': async (d) => { await store.updateService(d.id, { bumped_at: new Date().toISOString(), expires_at: new Date(Date.now() + 14 * 24 * H).toISOString() }); toast('Bumped to the top', 'ok'); render(); },
  'svc-close': async (d) => { if (!confirm('Close this listing?')) return; await store.updateService(d.id, { status: 'closed' }); toast('Listing closed'); render(); },
  'svc-delete': async (d) => { if (!confirm('Delete this listing for good?')) return; await store.deleteService(d.id); toast('Listing deleted'); if (route.name === 'service') location.hash = '#/services'; else render(); },
  leave: async () => { if (!confirm('Leave this party?')) return; await store.removeMember(route.id, me.id); render(); },
  bump: async () => {
    const p = await store.getParty(route.id);
    const cap = new Date(p.created_at).getTime() + 7 * 24 * H - 60e3;
    const next = Math.min(Math.max(Date.now(), new Date(p.expires_at).getTime()) + 3 * H, cap);
    await store.updateParty(route.id, { expires_at: new Date(next).toISOString() });
    toast('Listing extended', 'ok'); render();
  },
  close: async () => { await store.updateParty(route.id, { status: 'closed' }); toast('Listing closed'); render(); },
  reopen: async () => { await store.updateParty(route.id, { status: 'open' }); toast('Listing reopened', 'ok'); render(); },
  'delete-party': async () => {
    if (!confirm('Delete this party and its chat? This cannot be undone.')) return;
    await store.deleteParty(route.id); toast('Party deleted'); location.hash = '#/';
  },
  'delete-char': async (d) => {
    if (!confirm('Delete this character?')) return;
    await store.deleteCharacter(d.id); myChars = myChars.filter((c) => c.id !== d.id); render();
  },
  'delete-account': async () => {
    if (prompt('This deletes everything permanently. Type DELETE to confirm.') !== 'DELETE') return;
    await store.deleteAccount(); me = null; await loadMe(); toast('Account deleted'); location.hash = '#/';
  },
};

async function onClick(e) {
  const el = e.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = ACTIONS[el.dataset.action];
  if (!fn) return;
  if (el.dataset.action === 'close-modal' && e.target !== el && !el.classList.contains('modal-x')) return;
  e.preventDefault();
  el.disabled = true;
  try { await fn(el.dataset, el, e); } catch (err) { console.error(err); toast(err.message, 'error'); } finally { el.disabled = false; }
}

boot();
