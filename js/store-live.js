// Real backend: Supabase (free tier) for login, database and live updates.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const PROFILE = '*';
const PUBLIC_PROFILE = 'id,display_name,avatar_url,server';
// Usernames are stored as <username>@players.dnpals.lat. That address never receives mail.
const ACCOUNT_DOMAIN = 'players.dnpals.lat';
const toLoginEmail = (username) => `${username.trim().toLowerCase()}@${ACCOUNT_DOMAIN}`;

function friendly(error) {
  const code = error?.code;
  let msg = error?.message || 'Something went wrong.';
  if (code === '23505') msg = 'You already did that.';
  else if (code === '42501') msg = "You don't have permission to do that.";
  else if (code === '23514') msg = 'Some fields are invalid or too long.';
  else if (/fetch/i.test(msg)) msg = 'Could not reach the server. Check your connection.';
  return new Error(msg);
}

function authError(error) {
  const code = error?.code || '';
  const msg = error?.message || '';
  if (error?.status === 429 || /rate_limit/.test(code)) return new Error('Too many attempts. Please wait a few minutes and try again.');
  if (code === 'user_already_exists' || /already registered/i.test(msg)) return new Error('That username is taken. Try another one.');
  if (code === 'invalid_credentials' || /invalid login credentials/i.test(msg)) return new Error('Wrong username or password.');
  if (code === 'weak_password' || /password/i.test(msg) && /least|weak|short/i.test(msg)) return new Error('That password is too weak. Use at least 8 characters.');
  if (code === 'email_not_confirmed') return new Error('Accounts need "Confirm email" turned off in Supabase. Ask the site admin.');
  if (/signup_disabled/.test(code)) return new Error('New accounts are turned off right now.');
  return new Error(msg || 'Login failed. Please try again.');
}

export async function createLiveStore() {
  const { createClient } = await import(LIB);
  const sb = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });

  let user = null;
  const toUser = (u) => (u ? { id: u.id, provider: u.app_metadata?.provider || 'unknown', meta: u.user_metadata || {} } : null);
  const ok = (res) => { if (res.error) throw friendly(res.error); return res.data; };
  const needUser = () => { if (!user) throw new Error('Please sign in first.'); return user; };
  // Discord accounts: ask the database to copy name, username and link from Discord.
  // Does nothing for username accounts.
  const refreshDiscord = async () => {
    if (user?.provider !== 'discord') return;
    const { error } = await sb.rpc('refresh_discord_profile');
    if (error) console.warn('Could not refresh Discord profile:', error.message);
  };
  const changed = (rows) => { if (!rows || !rows.length) throw new Error("That didn't work. You may not have permission."); return rows; };

  const store = {
    mode: 'live',
    authError: null,

    async init() {
      const url = new URL(location.href);
      this.authError = url.searchParams.get('error_description');
      const { data } = await sb.auth.getSession(); // also finishes a Discord login redirect
      user = toUser(data.session?.user);
      await refreshDiscord();
      if (url.searchParams.has('code') || url.searchParams.has('error')) {
        history.replaceState(null, '', url.pathname + url.hash);
      }
      return user;
    },

    user: () => user,

    onAuthChange(cb) {
      sb.auth.onAuthStateChange((_event, session) => {
        const u = toUser(session?.user);
        if ((u && u.id) !== (user && user.id)) {
          user = u;
          // never call Supabase inside this callback directly
          setTimeout(async () => { await refreshDiscord(); cb(u); }, 0);
        }
      });
    },

    // Discord sign-in (the other option next to username + password).
    async signIn(provider) {
      sessionStorage.setItem('dnpals-return', location.hash || '#/');
      const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } });
      if (error) throw friendly(error);
    },

    // Username + password accounts. No email is sent and none is needed.
    async register(username, password) {
      const { data, error } = await sb.auth.signUp({ email: toLoginEmail(username), password });
      if (error) throw authError(error);
      if (!data.session) throw new Error('Account created, but "Confirm email" is still on in Supabase. Ask the site admin to turn it off.');
    },
    async login(username, password) {
      const { error } = await sb.auth.signInWithPassword({ email: toLoginEmail(username), password });
      if (error) throw authError(error);
    },

    async signOut() { await sb.auth.signOut(); user = null; },

    // ---- profiles & characters ----
    async getProfile(id) {
      return ok(await sb.from('profiles').select(PROFILE).eq('id', id).maybeSingle());
    },
    // Display name = username (locked). Players fill in their Discord username + link.
    async saveProfile({ discord_handle, discord_link, server, bio }) {
      const u = needUser();
      return ok(await sb.from('profiles').update({ discord_handle, discord_link, server, bio })
        .eq('id', u.id).select(PROFILE).single());
    },
    // ---- my parties, permanent parties, schedules ----
    async listMyParties() {
      const u = needUser();
      const sel = `*, leader:profiles!parties_leader_fk(${PROFILE}), leader_char:characters!parties_leader_char_fk(*),
                   members:party_members(user_id,status,role, profile:profiles!party_members_user_fk(${PROFILE}))`;
      const [led, mine] = await Promise.all([
        sb.from('parties').select(sel).eq('leader_id', u.id).order('created_at', { ascending: false }).limit(50),
        sb.from('party_members').select('party_id,status').eq('user_id', u.id).limit(100),
      ]);
      const ids = ok(mine).map((m) => m.party_id);
      const joined = ids.length ? ok(await sb.from('parties').select(sel).in('id', ids).order('created_at', { ascending: false })) : [];
      const all = new Map([...ok(led), ...joined].map((p) => [p.id, p]));
      return [...all.values()];
    },
    async makePermanent(id, { days = [], time = null } = {}) {
      changed(ok(await sb.from('parties').update({ permanent: true, status: 'closed', recruit_until: null, schedule_days: days, schedule_time: time })
        .eq('id', id).select('id')));
    },
    async setRecruiting(id, hours) {
      const patch = hours > 0
        ? { status: 'open', recruit_until: new Date(Date.now() + hours * 3600e3).toISOString() }
        : { status: 'closed', recruit_until: null };
      changed(ok(await sb.from('parties').update(patch).eq('id', id).select('id')));
    },
    async saveSchedule(id, days, time) {
      changed(ok(await sb.from('parties').update({ schedule_days: days, schedule_time: time }).eq('id', id).select('id')));
    },
    async listRsvps(partyId, dates) {
      if (!dates.length) return [];
      return ok(await sb.from('party_rsvps').select('user_id,run_date,status').eq('party_id', partyId).in('run_date', dates));
    },
    async rsvp(partyId, date, status) {
      const u = needUser();
      ok(await sb.from('party_rsvps').upsert({ party_id: partyId, user_id: u.id, run_date: date, status, updated_at: new Date().toISOString() },
        { onConflict: 'party_id,user_id,run_date' }));
    },

    // ---- services marketplace ----
    async listServices() {
      return ok(await sb.from('services').select(`*, seller:profiles(${PROFILE})`)
        .eq('status', 'open').gt('expires_at', new Date().toISOString())
        .order('bumped_at', { ascending: false }).limit(200));
    },
    async myServices() {
      const u = needUser();
      return ok(await sb.from('services').select('*').eq('seller_id', u.id).order('created_at', { ascending: false }).limit(50));
    },
    async getService(id) {
      return ok(await sb.from('services').select(`*, seller:profiles(${PROFILE})`).eq('id', id).maybeSingle());
    },
    // Private buyer-seller chat on a listing (one conversation per buyer).
    async listThreads(serviceId) {
      return ok(await sb.from('service_threads').select(`*, buyer:profiles!service_threads_buyer_id_fkey(${PUBLIC_PROFILE})`)
        .eq('service_id', serviceId).order('last_at', { ascending: false }));
    },
    async myThread(serviceId) {
      const u = needUser();
      return ok(await sb.from('service_threads').select('*').eq('service_id', serviceId).eq('buyer_id', u.id).maybeSingle());
    },
    async startThread(service) {
      const u = needUser();
      return ok(await sb.from('service_threads').insert({ service_id: service.id, buyer_id: u.id, seller_id: service.seller_id }).select('*').single());
    },
    async listServiceMessages(threadId) {
      return ok(await sb.from('service_messages').select('id,body,created_at,sender_id').eq('thread_id', threadId).order('created_at').limit(300));
    },
    async sendServiceMessage(threadId, body) {
      const u = needUser();
      ok(await sb.from('service_messages').insert({ thread_id: threadId, sender_id: u.id, body }));
    },
    async createService(s) {
      const u = needUser();
      return ok(await sb.from('services').insert({ ...s, seller_id: u.id }).select('id').single()).id;
    },
    async updateService(id, patch) {
      changed(ok(await sb.from('services').update(patch).eq('id', id).select('id')));
    },
    async deleteService(id) {
      changed(ok(await sb.from('services').delete().eq('id', id).select('id')));
    },

    // ---- hero mini-game ----
    async saveHero({ avatar_base, avatar_skin, avatar_hair, avatar_hair_color }) {
      const u = needUser();
      return ok(await sb.from('profiles').update({ avatar_base, avatar_skin, avatar_hair, avatar_hair_color })
        .eq('id', u.id).select(PROFILE).single());
    },
    async chooseSpec(spec) {
      ok(await sb.rpc('choose_spec', { p_spec: spec }));
    },
    async markCleared(partyId) {
      return ok(await sb.rpc('mark_party_cleared', { p_party: partyId }));
    },
    async listClears(userId) {
      return ok(await sb.from('clears').select('kind,exp,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(500));
    },

    async listCharacters(ownerId) {
      return ok(await sb.from('characters').select('*').eq('owner_id', ownerId).order('created_at'));
    },
    async addCharacter({ name, class: cls, nstg }) {
      const u = needUser();
      return ok(await sb.from('characters').insert({ owner_id: u.id, name, class: cls, nstg }).select().single());
    },
    async deleteCharacter(id) {
      changed(ok(await sb.from('characters').delete().eq('id', id).select('id')));
    },

    // ---- parties ----
    async listParties() {
      return ok(await sb.from('parties')
        .select(`*, leader:profiles!parties_leader_fk(${PUBLIC_PROFILE}),
                 leader_char:characters!parties_leader_char_fk(*),
                 members:party_members(user_id,status,role)`)
        .eq('status', 'open').gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false }).limit(300));
    },
    async getParty(id) {
      const p = ok(await sb.from('parties')
        .select(`*, leader:profiles!parties_leader_fk(${PROFILE}),
                 leader_char:characters!parties_leader_char_fk(*),
                 members:party_members(*, profile:profiles!party_members_user_fk(${PROFILE}),
                                          character:characters!party_members_char_fk(*))`)
        .eq('id', id).maybeSingle());
      if (p) p.members.sort((a, b) => a.created_at.localeCompare(b.created_at));
      return p;
    },
    async createParty(p) {
      const u = needUser();
      return ok(await sb.from('parties').insert({ ...p, leader_id: u.id }).select('id').single()).id;
    },
    async updateParty(id, patch) {
      changed(ok(await sb.from('parties').update(patch).eq('id', id).select('id')));
    },
    async deleteParty(id) {
      changed(ok(await sb.from('parties').delete().eq('id', id).select('id')));
    },

    // ---- joining ----
    async joinParty(partyId, { character_id, role, message, instant }) {
      const u = needUser();
      ok(await sb.from('party_members').insert({
        party_id: partyId, user_id: u.id, character_id: character_id || null,
        role: role || null, message: message || null, status: instant ? 'accepted' : 'pending',
      }));
    },
    async setMemberStatus(partyId, userId, status) {
      changed(ok(await sb.from('party_members').update({ status })
        .eq('party_id', partyId).eq('user_id', userId).select('user_id')));
    },
    async removeMember(partyId, userId) {
      changed(ok(await sb.from('party_members').delete()
        .eq('party_id', partyId).eq('user_id', userId).select('user_id')));
    },

    // ---- party chat ----
    async listMessages(partyId) {
      const rows = ok(await sb.from('messages')
        .select(`id,body,created_at,user_id, author:profiles!messages_user_fk(${PUBLIC_PROFILE})`)
        .eq('party_id', partyId).order('created_at', { ascending: false }).limit(100));
      return rows.reverse();
    },
    async sendMessage(partyId, body) {
      const u = needUser();
      ok(await sb.from('messages').insert({ party_id: partyId, user_id: u.id, body }));
    },

    // ---- "my stuff" ----
    async myActivity() {
      const u = needUser();
      const [hosting, joined] = await Promise.all([
        sb.from('parties').select('id,title,kind,status,expires_at,created_at,size,members:party_members(status)')
          .eq('leader_id', u.id).order('created_at', { ascending: false }).limit(20),
        sb.from('party_members').select('status,created_at, party:parties(id,title,kind,status,expires_at)')
          .eq('user_id', u.id).order('created_at', { ascending: false }).limit(20),
      ]);
      return { hosting: ok(hosting), joined: ok(joined).filter((j) => j.party) };
    },

    async deleteAccount() {
      ok(await sb.rpc('delete_me'));
      await sb.auth.signOut();
      user = null;
    },

    // Live updates: calls cb({ table, party_id }) whenever something changes.
    subscribe(cb) {
      const fire = (table) => (payload) => cb({ table, party_id: payload.new?.thread_id || payload.new?.party_id || payload.old?.party_id || payload.new?.id || payload.old?.id });
      const ch = sb.channel('dnpals-live')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'parties' }, fire('parties'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'party_members' }, fire('party_members'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, fire('messages'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, fire('services'))
        .on('postgres_changes', { event: '*', schema: 'public', table: 'party_rsvps' }, fire('party_rsvps'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'service_messages' }, fire('service_messages'))
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'service_threads' }, fire('service_threads'))
        .subscribe();
      return () => sb.removeChannel(ch);
    },
  };
  return store;
}
