# DNPals: Dragon Nest party finder

A free, community-run website for finding parties in Dragon Nest.

- **Two ways to sign in**: username + password (no email, no verification; the username is the public name and can't be changed), or **Discord** (name, Discord username and Discord link are filled in automatically)
- **Required profile**: Discord username + Discord link (typed in by username accounts, automatic for Discord accounts) and at least one character (IGN, DN SEA class, NSTG DLB1–14) before you can join or post
- **Post a party**: pick a nest (party size fills in automatically), categories (Clear Run, EXP Required, Exploration, Swap Carry), minimum NSTG, roles needed, now or scheduled
- One server: **SEA [REEF]**
- **Two ways to join**: ⚡ *instant join* or *ask to join* (leader accepts or declines)
- **Quick Match**: pick your character and see the parties that need your role, accept your NSTG and have a free slot
- **Party chat**: live chat that only the party can see
- **Four tabs**: Party Finder, My Parties, Services and Arena
- **Arena (Nest Clash)**: a solo turn-based card duel with your own hero, Axie-style adventure (5 nest chapters × Hatchling / Elite / Boss, 1-3 stars). Each base class has its own 10-card deck (cards unlock with hero level) and every specialization adds 3 signature cards (275 original cards in `js/cards.js`, engine in `js/duel.js`). Energy: +3 per round, unspent energy carries over (max 10). Unplayed cards stay in hand; at each new round the rest of the deck is shuffled and the hand refills to 5. Battle choreography uses GSAP 3.13 (loaded from cdn.jsdelivr.net, optional) in `js/battle.js`, with 23 original pixel skill effects drawn in code in `js/skillfx.js`. Stage progress is saved in the browser for now
- **Permanent parties** (static teams): never expire, private to members, weekly schedule in server time (GMT+8) with Going / Maybe / Can't replies and a repeating calendar event; the leader can reopen recruiting (public post) any time and kick members
- **Services marketplace**: carries, swap carries, coaching and more, with price and Discord contact; bump, close or delete your own listings; each listing opens into a page with a private 1-on-1 chat per buyer (the seller gets an inbox)
- **Pixel hero mini-game**: every player creates an animated pixel hero (11 base classes, skin and hair). The hero shows in the top-right corner, in a visitable room, and in each party's battle scene facing the nest's boss. When the leader marks a run as cleared, everyone in the party gets EXP; at Lv 5 players pick a specialization or spin-off (54 looks, each with an emblem). Design sheet: `pixel-lab.html` (local only)
- Filters, shareable invite links, live updates, and it works on phones

Costs **$0**: static website (free hosting) + [Supabase](https://supabase.com) free tier (login + database + live updates).

---

## 1. Try it on your PC (demo mode)

Needs Python (already installed on this PC).

```powershell
python serve.py
```

Open http://localhost:5173. With no Supabase keys, the site runs in **demo mode**: sample parties, fake sign-in, and everything is saved only in your browser. Use it to look around and to test your changes.

## 2. Create the free backend (Supabase), about 10 minutes

1. Sign up at https://supabase.com and click **New project** (free plan; pick the region closest to your players).
2. Open **SQL Editor → New query**, paste everything from [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. You should see "Success".
   Then do the same with [`supabase/002-sea-reef-update.sql`](supabase/002-sea-reef-update.sql) (NSTG, categories, character required, Discord names)
   then [`supabase/003-email-login.sql`](supabase/003-email-login.sql), [`supabase/004-username-login.sql`](supabase/004-username-login.sql) (username accounts, Discord link) and finally [`supabase/005-discord-and-username.sql`](supabase/005-discord-and-username.sql) (Discord as a second option) and [`supabase/006-hero-minigame.sql`](supabase/006-hero-minigame.sql) (pixel heroes, EXP, clears, Lv 5 specializations) and [`supabase/007-permanent-parties-services.sql`](supabase/007-permanent-parties-services.sql) (permanent parties, weekly schedules, RSVPs, services) and [`supabase/008-service-chat.sql`](supabase/008-service-chat.sql) (private buyer-seller chat on services). All are safe to run again.
3. Go to **Project Settings → API** (or **Connect**). Copy the **Project URL** and the **anon / publishable key** into [`js/config.js`](js/config.js):

   ```js
   export const SUPABASE_URL = 'https://abcd1234.supabase.co';
   export const SUPABASE_KEY = 'eyJhbGciOi...';   // anon/publishable key, safe to be public
   ```

   ⚠️ Never put the **service_role** / **secret** key in the website.

## 3. Turn on username + password accounts

In **Supabase → Authentication → Sign In / Providers**:

1. **Email** provider: keep it **enabled**, and turn **"Confirm email" OFF**. (Usernames are stored as `<username>@players.dnpals.lat`, an address that never receives mail, so there must be no confirmation email.)
2. Make sure **"Allow new users to sign up"** is on.
3. **Discord** (optional second option): create an app at https://discord.com/developers/applications, add the redirect `https://<your-project>.supabase.co/auth/v1/callback` under **OAuth2**, and paste its Client ID + Secret into **Providers → Discord**.
4. Recommended: **Authentication → Policies / Passwords**: minimum length 8.

**Forgotten passwords** can't be reset by email. As the admin you can set a new one in **SQL Editor** (replace the username and password):

```sql
update auth.users
set encrypted_password = extensions.crypt('NewPassword123', extensions.gen_salt('bf'))
where email = 'theirusername@players.dnpals.lat';
```

## 4. Tell Supabase where your site lives

**Authentication → URL Configuration**:

- **Site URL**: `https://dnpals.lat`
- **Redirect URLs**: add `https://dnpals.lat/` **and** `http://localhost:5173/` (not needed for username login, but harmless)

## 5. Hosting

The site used to run at https://dnpals.lat on a private server; it has been taken offline there. It is a static site (no build step), so any static host works. Only the public files are needed: `index.html`, `css/`, `js/`, `assets/`.

- **GitHub Pages**: create a GitHub repo, upload this folder, then go to **Settings → Pages → Deploy from branch → main / root**. Your site appears at `https://<you>.github.io/<repo>/`.
- **Cloudflare Pages** or **Netlify**: drag and drop this folder in their dashboard (no build command, output folder = `/`).

Remember to add the final address in steps 3 and 4.

---

## Customize

Everything game-specific is in [`js/config.js`](js/config.js): the server, NSTG stages, the nest list (with party sizes), categories, roles and the DN SEA class list (grouped by base class; `JOB_ROLES` says which jobs can tank/heal/buff for Quick Match). Edit it, check locally, then run `deploy.ps1`.

To try changes without touching real data, open http://localhost:5173/?demo. The `?demo` switch runs the offline demo even when Supabase is configured.

## How it fits together

| File | What it does |
|---|---|
| `index.html` | Page shell (header, footer) |
| `css/style.css` | All the styling |
| `js/config.js` | Your settings and game data |
| `js/app.js` | Pages: browse, Quick Match, post party, party lobby and chat, profiles |
| `js/store-live.js` | Talks to Supabase (login, database, live updates) |
| `js/store-demo.js` | Offline demo version of the same functions |
| `js/ui.js` | Small helpers (safe HTML, time formatting, toasts) |
| `supabase/schema.sql` | Database tables plus the security rules |

**Security** is enforced by the database itself (row-level security), not just by the page:

- Only you can edit your profile, characters, and parties.
- Only the leader can accept, decline, or kick.
- Parties can't be overfilled.
- Each player can have at most 3 open listings.
- Only party members can read the party chat.
- Players can delete their account from their profile page.

## Free-tier things to know

- Supabase **pauses a free project after 7 days with no activity**. Open the dashboard and click *Restore* if that happens. An active community keeps it awake.
- The free plan's limits (500 MB database, 50k monthly users, 200 live connections) are plenty for a community site.
- Old listings hide automatically when they expire. To also delete them from the database, see the optional `pg_cron` snippet at the end of `schema.sql`.

---

*Fan-made community site. Not affiliated with or endorsed by the makers or publishers of Dragon Nest.*
