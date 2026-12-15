// Offline demo backend: same functions as store-live.js, but everything is
// saved in this browser's localStorage. Used when config.js has no Supabase keys.
import { SERVERS, nestInfo, classInfo } from './config.js';
import { levelFor, expForClear, SPEC_LEVEL } from './hero.js';

const KEY = 'dnpals-demo-v6';
const H = 3600e3;
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36));
const iso = (ms) => new Date(ms).toISOString();
const fail = (msg) => { throw new Error(msg); };

const SAMPLE_PLAYERS = [
  { name: 'Lunaria', handle: 'lunaria.dn', chars: [['Lunaria', 'Saint', 12]] },
  { name: 'Kaizer', handle: 'kaizer_88', chars: [['KaizerGL', 'Gladiator', 14]] },
  { name: 'Mochi', handle: 'mochimochi', chars: [['MochiBD', 'Blade Dancer', 9]] },
  { name: 'Raven', handle: 'ravenx', chars: [['RavenSh', 'Raven', 11]] },
  { name: 'Pip', handle: 'pip.heals', chars: [['PipPhys', 'Physician', 7]] },
  { name: 'Selene', handle: 'selene.arc', chars: [['SeleneWW', 'Wind Walker', 13]] },
];

function seed() {
  const db = { profiles: {}, characters: {}, parties: {}, members: [], messages: [], clears: [], me: null };
  const LOOKS = [['light', 'long', 'blonde', 260], ['tan', 'spiky', 'black', 420], ['pale', 'ponytail', 'pink', 90], ['medium', 'short', 'silver', 160], ['deep', 'short', 'brown', 40], ['light', 'long', 'green', 150]];
  const now = Date.now();
  const ids = SAMPLE_PLAYERS.map((p, i) => {
    const id = `sample-${i}`;
    const [skin, hair, hairColor, exp] = LOOKS[i];
    const job = p.chars[0][1];
    db.profiles[id] = {
      id, display_name: p.name, avatar_url: null, discord_handle: p.handle, discord_link: `https://discord.com/users/10000000000000000${i}`, server: SERVERS[0], bio: null, created_at: iso(now - 30 * 24 * H), sample: true,
      avatar_base: classInfo(job).base, avatar_spec: levelFor(exp) >= SPEC_LEVEL ? job : null, avatar_skin: skin, avatar_hair: hair, avatar_hair_color: hairColor, exp, clears: Math.round(exp / 18),
    };
    p.chars.forEach(([name, cls, nstg]) => {
      const cid = `${id}-c`;
      db.characters[cid] = { id: cid, owner_id: id, name, class: cls, nstg, level: 1, created_at: iso(now) };
    });
    return id;
  });
  const party = (leader, p, minsAgo) => {
    const id = uid();
    const n = nestInfo(p.kind);
    db.parties[id] = {
      id, leader_id: leader, leader_character_id: `${leader}-c`, dungeon: n.name, difficulty: n.diff, size: n.size,
      min_level: null, min_nstg: null, tags: [], roles_needed: [], auto_accept: false, starts_at: null, notes: null,
      status: 'open', server: SERVERS[0], created_at: iso(now - minsAgo * 60e3), expires_at: iso(now + 6 * H), sample: true, ...p,
    };
    return id;
  };
  const p1 = party(ids[1], { title: 'Gold DN HC, need healer, fast clear', kind: 'gold-hc', min_nstg: 12, tags: ['Clear Run', 'EXP Required'], roles_needed: ['Healer'], notes: 'Know the mechanics pls. Voice optional.' }, 4);
  party(ids[0], { title: 'Chill PFDN Light, newbies welcome', kind: 'pfdn-light', tags: ['Exploration'], roles_needed: ['DPS', 'Tank'], auto_accept: true, notes: "I'll explain everything, no pressure :)" }, 11);
  party(ids[2], { title: 'Bone DN Normal 8-man, tomorrow night', kind: 'bone-normal', min_nstg: 9, tags: ['Clear Run'], roles_needed: ['Healer', 'Buffer', 'DPS'], starts_at: iso(now + 26 * H), expires_at: iso(now + 30 * H) }, 25);
  party(ids[3], { title: 'BDN Trial Normal practice', kind: 'bdnt-normal', tags: ['Exploration'], auto_accept: true, notes: 'Learning the patterns together.' }, 40);
  party(ids[5], { title: 'RCR EX swap carry', kind: 'rcr-ex', tags: ['Swap Carry'], roles_needed: ['DPS'] }, 55);
  db.members.push({ party_id: p1, user_id: ids[3], character_id: `${ids[3]}-c`, role: 'DPS', message: null, status: 'accepted', created_at: iso(now - 3 * 60e3) });
  // A permanent (static) party that is recruiting again.
  const st = party(ids[0], { title: 'Weekly Gold HC static: 1 healer slot', kind: 'gold-hc', permanent: true, recruit_until: iso(now + 2 * 24 * H),
    expires_at: '9999-12-31T00:00:00Z', schedule_days: [6, 0], schedule_time: '21:00', roles_needed: ['Healer'], tags: ['Clear Run'],
    notes: 'Same team every weekend. Need a consistent healer.' }, 300);
  [ids[1], ids[2], ids[5]].forEach((u, i) => db.members.push({ party_id: st, user_id: u, character_id: `${u}-c`, role: i ? 'DPS' : 'Tank', message: null, status: 'accepted', created_at: iso(now - 200 * 60e3) }));
  db.rsvps = [];
  db.services = [
    { id: uid(), seller_id: ids[1], kind: 'carry', nest_kind: 'gold-hc', title: 'Gold DN HC carry, guaranteed clear', price: '80M gold', details: 'Full clear, you just stay alive. Weekend slots only.', status: 'open', created_at: iso(now - 3 * H), bumped_at: iso(now - 3 * H), expires_at: iso(now + 10 * 24 * H) },
    { id: uid(), seller_id: ids[5], kind: 'swap-carry', nest_kind: 'rcr-ex', title: 'RCR EX swap carry', price: 'Swap', details: 'I carry your RCR EX, you help with my PFDN Normal.', status: 'open', created_at: iso(now - 9 * H), bumped_at: iso(now - 9 * H), expires_at: iso(now + 12 * 24 * H) },
    { id: uid(), seller_id: ids[4], kind: 'coaching', nest_kind: 'bone-normal', title: 'Bone DN mechanics coaching (healer POV)', price: 'Free', details: 'Learn the patterns before your first run.', status: 'open', created_at: iso(now - 26 * H), bumped_at: iso(now - 26 * H), expires_at: iso(now + 6 * 24 * H) },
  ];
  return db;
}

export function createDemoStore() {
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY)); } catch { db = null; }
  if (!db) db = seed();
  // keep the sample listings fresh so the demo never looks empty
  for (const p of Object.values(db.parties)) {
    if (p.sample && new Date(p.expires_at) < Date.now() + H) p.expires_at = iso(Date.now() + 6 * H);
  }
  const listeners = new Set();
  let authCb = () => {};
  const save = () => localStorage.setItem(KEY, JSON.stringify(db));
  const emit = (table, party_id) => listeners.forEach((f) => f({ table, party_id }));
  save();

  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    const wasMe = db.me;
    try { db = JSON.parse(e.newValue) || seed(); } catch { return; }
    if (wasMe !== db.me) authCb(user());
    emit('parties');
  });

  const user = () => (db.me ? { id: db.me, provider: db.profiles[db.me]?.provider || 'discord', meta: {} } : null);
  const needUser = () => user() || fail('Please sign in first.');
  const pub = (id) => (db.profiles[id] ? { ...db.profiles[id] } : null);
  const char = (id) => (id && db.characters[id] ? { ...db.characters[id] } : null);
  const membersOf = (pid) => db.members.filter((m) => m.party_id === pid);
  const isOpen = (p) => p.status === 'open' && new Date(p.expires_at) > Date.now() && (!p.permanent || new Date(p.recruit_until || 0) > Date.now());
  // Same rule as the database: private permanent parties are only visible to their members.
  const canSee = (p, uid2) => !p.permanent || isOpen(p) || p.leader_id === uid2 || membersOf(p.id).some((m) => m.user_id === uid2);
  db.rsvps ||= []; db.services ||= []; db.threads ||= []; db.smsgs ||= [];
  const inParty = (pid, u) => db.parties[pid]?.leader_id === u || membersOf(pid).some((m) => m.user_id === u && m.status === 'accepted');
  const acceptedCount = (pid) => membersOf(pid).filter((m) => m.status === 'accepted').length;
  const later = (ms, fn) => setTimeout(() => { fn(); save(); }, ms);

  return {
    mode: 'demo',
    authError: null,
    async init() { return user(); },
    user,
    onAuthChange(cb) { authCb = cb; },

    // Demo accounts: username + password, kept only in this browser (passwords are not secured here).
    async register(username, password) {
      db.accounts ||= {};
      if (db.accounts[username]) fail('That username is taken. Try another one.');
      if (password.length < 8) fail('That password is too weak. Use at least 8 characters.');
      const id = `demo-${username}`;
      db.accounts[username] = { id, password };
      db.profiles[id] = { id, display_name: username, avatar_url: null, discord_handle: null, discord_link: null, server: SERVERS[0], bio: null, created_at: iso(Date.now()), provider: 'email', exp: 0, clears: 0 };
      db.me = id;
      save();
      authCb(user());
    },
    async login(username, password) {
      const acc = db.accounts?.[username];
      if (!acc || acc.password !== password) fail('Wrong username or password.');
      db.me = acc.id;
      save();
      authCb(user());
    },
    // Demo Discord sign-in: Discord username + link are filled in automatically.
    async signIn() {
      const id = 'demo-discord';
      db.profiles[id] ||= { id, display_name: 'Discord Tester', avatar_url: null, discord_handle: 'discord.tester', discord_link: 'https://discord.com/users/123456789012345678', server: SERVERS[0], bio: null, created_at: iso(Date.now()), provider: 'discord' };
      db.me = id;
      save();
      authCb(user());
    },
    async signOut() { db.me = null; save(); authCb(null); },
    async getProfile(id) { return pub(id); },

    // ---- hero mini-game (same rules as the database) ----
    async saveHero({ avatar_base, avatar_skin, avatar_hair, avatar_hair_color }) {
      const p = db.profiles[needUser().id];
      if (p.avatar_base !== avatar_base) p.avatar_spec = null;
      Object.assign(p, { avatar_base, avatar_skin, avatar_hair, avatar_hair_color });
      save();
      return { ...p };
    },
    async chooseSpec(spec) {
      const p = db.profiles[needUser().id];
      if (classInfo(spec).base !== p.avatar_base) fail('That specialization does not belong to your base class.');
      if (levelFor(p.exp || 0) < SPEC_LEVEL) fail('Reach Lv 5 to choose a specialization.');
      p.avatar_spec = spec;
      save();
    },
    async markCleared(partyId) {
      const u = needUser();
      const p = db.parties[partyId];
      if (!p) fail('Party not found.');
      if (p.leader_id !== u.id) fail('Only the party leader can mark a clear.');
      if (!p.permanent && p.cleared_at) fail('This party is already marked as cleared.');
      if (p.permanent && p.last_cleared_at && new Date(p.last_cleared_at).toDateString() === new Date().toDateString()) fail("Today's run is already marked as cleared.");
      if (!p.permanent && p.starts_at && new Date(p.starts_at) > Date.now()) fail('You can mark it cleared once the run has started.');
      const accepted = membersOf(partyId).filter((m) => m.status === 'accepted').map((m) => m.user_id);
      if (!accepted.length) fail('A clear needs at least one other party member.');
      const xp = expForClear(p.kind, p.size);
      let credited = 0;
      for (const id of [p.leader_id, ...accepted]) {
        const prof = db.profiles[id];
        if (!prof) continue;
        db.clears.push({ party_id: partyId, user_id: id, kind: p.kind, exp: xp, created_at: iso(Date.now()) });
        prof.exp = (prof.exp || 0) + xp;
        prof.clears = (prof.clears || 0) + 1;
        credited++;
      }
      if (p.permanent) p.last_cleared_at = iso(Date.now());
      else { p.cleared_at = iso(Date.now()); p.status = 'closed'; }
      save();
      emit('parties', partyId);
      return credited;
    },
    async listClears(userId) {
      return (db.clears || []).filter((c) => c.user_id === userId).reverse();
    },
    async saveProfile({ discord_handle, discord_link, server, bio }) {
      const u = needUser();
      const p = db.profiles[u.id];
      // Same rule as the database: Discord accounts can't overwrite their Discord details.
      Object.assign(p, p.provider === 'discord' ? { server, bio } : { discord_handle, discord_link, server, bio });
      save();
      return pub(u.id);
    },
    async listCharacters(ownerId) {
      return Object.values(db.characters).filter((c) => c.owner_id === ownerId).sort((a, b) => a.created_at.localeCompare(b.created_at));
    },
    async addCharacter(c) {
      const u = needUser();
      const row = { id: uid(), owner_id: u.id, created_at: iso(Date.now()), ...c };
      db.characters[row.id] = row;
      save();
      return row;
    },
    async deleteCharacter(id) {
      if (db.characters[id]?.owner_id !== needUser().id) fail("That isn't your character.");
      delete db.characters[id];
      save();
    },

    // ---- my parties, permanent parties, schedules ----
    async listMyParties() {
      const u = needUser();
      return Object.values(db.parties).filter((p) => p.leader_id === u.id || membersOf(p.id).some((m) => m.user_id === u.id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((p) => ({ ...p, leader: pub(p.leader_id), leader_char: char(p.leader_character_id), members: membersOf(p.id).map((m) => ({ ...m, profile: pub(m.user_id) })) }));
    },
    async makePermanent(id, { days = [], time = null } = {}) {
      const p = db.parties[id];
      if (p?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      Object.assign(p, { permanent: true, status: 'closed', recruit_until: null, schedule_days: days, schedule_time: time, expires_at: '9999-12-31T00:00:00Z' });
      save(); emit('parties', id);
    },
    async setRecruiting(id, hours) {
      const p = db.parties[id];
      if (p?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      Object.assign(p, hours > 0 ? { status: 'open', recruit_until: iso(Date.now() + hours * H) } : { status: 'closed', recruit_until: null });
      save(); emit('parties', id);
    },
    async saveSchedule(id, days, time) {
      const p = db.parties[id];
      if (p?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      Object.assign(p, { schedule_days: days, schedule_time: time });
      save(); emit('parties', id);
    },
    async listRsvps(partyId, dates) {
      return db.rsvps.filter((r) => r.party_id === partyId && dates.includes(r.run_date));
    },
    async rsvp(partyId, date, status) {
      const u = needUser();
      if (!inParty(partyId, u.id)) fail('Only party members can reply.');
      db.rsvps = db.rsvps.filter((r) => !(r.party_id === partyId && r.user_id === u.id && r.run_date === date));
      db.rsvps.push({ party_id: partyId, user_id: u.id, run_date: date, status });
      save(); emit('party_rsvps', partyId);
    },

    // ---- services marketplace ----
    async listServices() {
      return db.services.filter((x) => x.status === 'open' && new Date(x.expires_at) > Date.now())
        .sort((a, b) => b.bumped_at.localeCompare(a.bumped_at)).map((x) => ({ ...x, seller: pub(x.seller_id) }));
    },
    async myServices() { const u = needUser(); return db.services.filter((x) => x.seller_id === u.id); },
    async getService(id) {
      const x = db.services.find((y) => y.id === id);
      return x ? { ...x, seller: pub(x.seller_id) } : null;
    },
    async listThreads(serviceId) {
      const u = needUser();
      return db.threads.filter((t) => t.service_id === serviceId && (t.seller_id === u.id || t.buyer_id === u.id))
        .sort((a, b) => b.last_at.localeCompare(a.last_at)).map((t) => ({ ...t, buyer: pub(t.buyer_id) }));
    },
    async myThread(serviceId) {
      const u = needUser();
      return db.threads.find((t) => t.service_id === serviceId && t.buyer_id === u.id) || null;
    },
    async startThread(service) {
      const u = needUser();
      if (service.seller_id === u.id) fail("You can't message your own listing.");
      const t = { id: uid(), service_id: service.id, buyer_id: u.id, seller_id: service.seller_id, created_at: iso(Date.now()), last_at: iso(Date.now()) };
      db.threads.push(t); save(); emit('service_threads', t.id);
      return t;
    },
    async listServiceMessages(threadId) {
      const u = needUser();
      const t = db.threads.find((x) => x.id === threadId);
      if (!t || ![t.buyer_id, t.seller_id].includes(u.id)) return [];
      return db.smsgs.filter((m) => m.thread_id === threadId);
    },
    async sendServiceMessage(threadId, body) {
      const u = needUser();
      const t = db.threads.find((x) => x.id === threadId);
      if (!t || ![t.buyer_id, t.seller_id].includes(u.id)) fail('Only the buyer and seller can chat here.');
      db.smsgs.push({ id: uid(), thread_id: threadId, sender_id: u.id, body, created_at: iso(Date.now()) });
      t.last_at = iso(Date.now()); save(); emit('service_messages', threadId);
      // Demo only: sample sellers reply so the chat feels alive.
      if (db.profiles[t.seller_id]?.sample && u.id === t.buyer_id && db.smsgs.filter((m) => m.thread_id === threadId).length === 1) {
        later(1500, () => {
          db.smsgs.push({ id: uid(), thread_id: threadId, sender_id: t.seller_id, body: 'Hi! Sure, I can do that. When are you free? I usually play after 8 PM.', created_at: iso(Date.now()) });
          t.last_at = iso(Date.now()); emit('service_messages', threadId);
        });
      }
    },
    async createService(x) {
      const u = needUser();
      if (db.services.filter((y) => y.seller_id === u.id && y.status === 'open').length >= 5) fail('You already have 5 open services. Close one first.');
      const id = uid();
      db.services.push({ id, seller_id: u.id, status: 'open', created_at: iso(Date.now()), bumped_at: iso(Date.now()), expires_at: iso(Date.now() + 14 * 24 * H), ...x });
      save(); emit('services');
      return id;
    },
    async updateService(id, patch) {
      const x = db.services.find((y) => y.id === id);
      if (x?.seller_id !== needUser().id) fail("You don't have permission to do that.");
      Object.assign(x, patch); save(); emit('services');
    },
    async deleteService(id) {
      const x = db.services.find((y) => y.id === id);
      if (x?.seller_id !== needUser().id) fail("You don't have permission to do that.");
      db.services = db.services.filter((y) => y.id !== id); save(); emit('services');
    },

    async listParties() {
      return Object.values(db.parties).filter(isOpen)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((p) => ({ ...p, leader: pub(p.leader_id), leader_char: char(p.leader_character_id), members: membersOf(p.id).map(({ user_id, status, role }) => ({ user_id, status, role })) }));
    },
    async getParty(id) {
      const p = db.parties[id];
      if (!p || !canSee(p, db.me)) return null;
      return {
        ...p, leader: pub(p.leader_id), leader_char: char(p.leader_character_id),
        members: membersOf(id).map((m) => ({ ...m, profile: pub(m.user_id), character: char(m.character_id) })),
      };
    },
    async createParty(p) {
      const u = needUser();
      const mine = Object.values(db.parties).filter((x) => x.leader_id === u.id && isOpen(x) && !x.permanent);
      if (!p.permanent && mine.length >= 3) fail('You already have 3 open parties. Close one first.');
      if (p.permanent) p = { ...p, expires_at: '9999-12-31T00:00:00Z' };
      const id = uid();
      db.parties[id] = { id, leader_id: u.id, status: 'open', created_at: iso(Date.now()), ...p };
      save();
      // Demo only: a sample player asks to join so you can try accepting.
      later(4000, () => {
        if (!db.parties[id] || !isOpen(db.parties[id])) return;
        db.members.push({ party_id: id, user_id: 'sample-4', character_id: 'sample-4-c', role: 'Healer', message: 'Hi! Physician here, can heal + buff 🙂', status: 'pending', created_at: iso(Date.now()) });
        emit('party_members', id);
      });
      return id;
    },
    async updateParty(id, patch) {
      if (db.parties[id]?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      Object.assign(db.parties[id], patch);
      save();
      emit('parties', id);
    },
    async deleteParty(id) {
      if (db.parties[id]?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      delete db.parties[id];
      db.members = db.members.filter((m) => m.party_id !== id);
      db.messages = db.messages.filter((m) => m.party_id !== id);
      save();
      emit('parties', id);
    },

    async joinParty(partyId, { character_id, role, message, instant }) {
      const u = needUser();
      const p = db.parties[partyId];
      if (!p || !isOpen(p)) fail('This party is closed.');
      if (p.leader_id === u.id) fail('You are the leader of this party.');
      if (membersOf(partyId).some((m) => m.user_id === u.id)) fail('You already did that.');
      const status = instant && p.auto_accept ? 'accepted' : 'pending';
      if (status === 'accepted' && acceptedCount(partyId) + 1 >= p.size) fail('This party is already full.');
      db.members.push({ party_id: partyId, user_id: u.id, character_id: character_id || null, role: role || null, message: message || null, status, created_at: iso(Date.now()) });
      save();
      emit('party_members', partyId);
      if (status === 'accepted' && p.sample) {
        later(1500, () => {
          const name = db.profiles[u.id]?.display_name || 'friend';
          db.messages.push({ id: uid(), party_id: partyId, user_id: p.leader_id, body: `Hey ${name}, welcome! I'll invite you in-game in a sec 👋`, created_at: iso(Date.now()) });
          emit('messages', partyId);
        });
      }
    },
    async setMemberStatus(partyId, userId, status) {
      const p = db.parties[partyId];
      if (p?.leader_id !== needUser().id) fail("You don't have permission to do that.");
      const m = membersOf(partyId).find((x) => x.user_id === userId) || fail('Player not found.');
      if (status === 'accepted' && m.status !== 'accepted' && acceptedCount(partyId) + 1 >= p.size) fail('This party is already full.');
      m.status = status;
      save();
      emit('party_members', partyId);
      if (status === 'accepted' && db.profiles[userId]?.sample) {
        later(1500, () => {
          db.messages.push({ id: uid(), party_id: partyId, user_id: userId, body: 'Thanks for the invite! What time do we start?', created_at: iso(Date.now()) });
          emit('messages', partyId);
        });
      }
    },
    async removeMember(partyId, userId) {
      const u = needUser();
      if (u.id !== userId && db.parties[partyId]?.leader_id !== u.id) fail("You don't have permission to do that.");
      db.members = db.members.filter((m) => !(m.party_id === partyId && m.user_id === userId));
      save();
      emit('party_members', partyId);
    },

    async listMessages(partyId) {
      const u = needUser();
      if (!inParty(partyId, u.id)) return [];
      return db.messages.filter((m) => m.party_id === partyId).slice(-100).map((m) => ({ ...m, author: pub(m.user_id) }));
    },
    async sendMessage(partyId, body) {
      const u = needUser();
      if (!inParty(partyId, u.id)) fail('Only party members can chat here.');
      db.messages.push({ id: uid(), party_id: partyId, user_id: u.id, body, created_at: iso(Date.now()) });
      save();
      emit('messages', partyId);
    },

    async myActivity() {
      const u = needUser();
      const hosting = Object.values(db.parties).filter((p) => p.leader_id === u.id)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .map((p) => ({ ...p, members: membersOf(p.id).map(({ status }) => ({ status })) }));
      const joined = db.members.filter((m) => m.user_id === u.id && db.parties[m.party_id])
        .map((m) => ({ status: m.status, created_at: m.created_at, party: { ...db.parties[m.party_id] } }));
      return { hosting, joined };
    },

    async deleteAccount() {
      const u = needUser();
      for (const p of Object.values(db.parties)) if (p.leader_id === u.id) delete db.parties[p.id];
      for (const c of Object.values(db.characters)) if (c.owner_id === u.id) delete db.characters[c.id];
      db.members = db.members.filter((m) => m.user_id !== u.id && db.parties[m.party_id]);
      db.messages = db.messages.filter((m) => m.user_id !== u.id);
      delete db.profiles[u.id];
      db.me = null;
      save();
      authCb(null);
    },

    subscribe(cb) { listeners.add(cb); return () => listeners.delete(cb); },
  };
}
