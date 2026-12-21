# Art Attack: project handoff (updated every message)

Upload this file and the project folder/zip to a new chat and say: "Continue working on this project using the handoff notes." Claude must **rewrite this file after every user message** (user's standing request).

## What it is
Multiplayer draw-and-guess game (own game, lineage: Squiggle Club → Sketchy Business → **Art Attack**). Originally a single-file Claude artifact using `claude.use("room")`; now a static multi-file site: **Supabase** (auth, profiles, stats, achievements, realtime rooms) + **GitHub → Vercel**.

## Repo layout (`art-attack/`)
- `index.html`: screens `#auth`, `#home`, `#lobby`, `#game`, modals `#profileModal`, `#styleModal`, `#toast`. `<body data-screen>` tracks the current screen.
- `styles/default.css`: default Neo-brutalism skin + token layer at the bottom (`--font-*`, `--bw`, `--rad*`, `--sh*`). `<style id="user-theme">` follows it.
- `js/accounts.js` (global `AA`): Supabase client, auth form, profile modal (name, pfp, password), stats/achievements (`AA.recordGame`), theme upload/sanitise (`AA.setTheme`), `AA.show(screen)`, `AA.toast`.
- `js/room-supabase.js`: `AA.room(code)` → adapter with the same API the game used from Claude's room (`emit/on/presence/peers/onPeers/leave`); topics `st guess pick ops chat close` as broadcast events; peers from presence; payload `{p: senderKey, d: data}`.
- `js/game.js`: game logic (host = earliest joiner by presence `t`). Entry points: `enterRoom(code|null)`, `leaveRoom()`, `bindRoom()`. `?room=CODE` auto-joins after login (`AA.autoJoin`).
- `supabase/schema.sql`: tables `profiles`, `player_stats`, `achievements`, RLS, signup trigger, `avatars` bucket + policies.
- `themes/pastel-sketch.css` example theme; `THEMING.md` = instructions for agents writing themes; `README.md` = setup (Supabase, GitHub, Vercel); `config.js` / `config.example.js`; `vercel.json`.

## Features
- Accounts: email+password (Supabase Auth), display name (2–14), pfp (cropped 160×160 PNG in `avatars/<uid>/avatar.png`), password change. Avatars show in player list and lobby chips (via presence `a`).
- Rooms by 4-letter code, host-only settings/start/stop, host-only custom words, test mode, bots removed (needs 2+ players, or test mode / "Practice solo").
- Scoring: guesser = speed(≤400) + order(+100/60/30, then 10) + streak(+25/turn, ≤100) + **first-guess streak** (+50 × (n−1), ≤200, resets when you aren't first) + no-hint(+20). Artist = avg speed + 40/guesser + 60 if all guessed + **Perfect Artist +120** (all guessed before any hint). `ok` messages carry `ms, fs, first`; `end` carries `perfect`.
- Achievements (9, defined in `ACH` in accounts.js, evaluated on game over from cumulative `player_stats`): First Blood, Speed Demon, Hot Streak, Perfect Artist, Champion, Regular, Mind Reader, High Roller, Sketchy Pro. Toast on unlock.
- Styles: 🎨 Style button → upload `.css` (sanitised, ≤100 KB), reset, download template. Saved in localStorage + `profiles.theme_css`. Dark mode toggle separate (`data-theme`).
- Tool buttons Pen/Fill/Eraser are SVG icons (aria-labels set). HSV+opacity colour picker with recent swatches (localStorage `aa-recent`). Bigger board (game grid max 1760px).

## Added in latest message
- **Stylus pressure:** points are `[x,y,q]` (q = pressure 0–100) for `pointerType==="pen"` strokes when `#prs` is checked; `#prsl` appears once a pen is seen. `drawOp` uses per-segment widths (`pf(q)=.15+.85q`); semi-transparent pressure strokes are drawn on an offscreen layer then composited with alpha. Uses `getCoalescedEvents` with 1.2px thinning. Mouse/touch strokes unchanged (2-element points).
- **Guest play:** `signInAnonymously` with display name in metadata (needs "Allow anonymous sign-ins" in Supabase). Guests get profile/stats like anyone; profile modal lets them upgrade via `updateUser({email,password})`; signing out warns that the guest account is lost. `A.isGuest` in accounts.js.

## Not done / caveats
- **Not tested against a live Supabase project** (no network/keys here). Only `node --check` syntax checks and an id cross-check were run. First thing to do after setup: two browsers, one room code.
- Stats/achievements and room sender ids are client-trusted (see README).
- Email confirmation setting in Supabase affects sign-up flow.
- Players can't join a game mid-way (they wait in lobby; "game in progress" note).
- Ideas: guest/anonymous login, leaderboard page, server-side stat validation (Postgres function), private channels, rejoin.

## User preferences / style
Short, direct changes; iterates visually. Default look = Neo-brutalism with hand-lettered text. Wants a handoff md updated every message.

## Change log
- Message 2 (this one): stylus pressure + guest login (see above). Docs updated.
- Message 1: split single-file artifact into a deployable project; added Supabase accounts/profile, realtime adapter, theme upload + THEMING.md, achievements, first-guess streak + perfect-artist scoring, icon tool buttons.
