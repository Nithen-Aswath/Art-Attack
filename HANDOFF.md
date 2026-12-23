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

## Added in latest message
- **Connection diagnostics:** `accounts.js` now validates `SUPABASE_URL` shape on boot, pings `/auth/v1/health`, and turns any fetch/network error into a clear message (wrong URL, paused project, blocker/VPN). The user hit "NetworkError when attempting to fetch resource." on the login screen: the shipped `config.js` is still the placeholder, so their deployed copy has a URL that's unreachable (typo/dashboard URL, paused free-tier project, or blocked supabase.co). Root cause not yet confirmed; needs the actual URL host.

## Added in latest message (message 7)
- **Game screen fits the window** (no more zooming out): compact CSS block at the end of `styles/default.css` (smaller top bar/bar/colour picker, 2-column HSV sliders) + `fitBoard()` in `game.js` sizes `#wrap` so top bar + `#bar` + board + `#tools` fit `innerHeight` (>900px wide only; also sets `#chat` height / `#players` max-height to match `#main`). Re-run on resize and via ResizeObserver on `#bar`/`#tools`. Checked in headless Chromium at 1280x720, 1366x768, 1536x864, 1920x1080: document height == viewport height.
- **Room code in the game bar:** `#gcode` button ("Room ABCD 📋", copies invite link) sits next to End round / Stop game; text set from `AA.roomCode` on start/sync.
- **Join / rejoin a game in progress:** presence now carries `u` (Supabase user id) and `g` (1 while the host's game runs). Lobby shows `#joingame` ("Join game in progress") when the host presence has `g`. Click sends topic `join` (added to `TOPICS` in `room-supabase.js`); host `hJoin()` matches `u` to an existing player (restores id/score/streak, un-gones them) or appends a new 0-point player, broadcasts `st {k:"ps"}` (new player list) and sends the joiner `st {k:"sync",to}` (config, players, round, phase, drawer, hint, time left, end word) plus chunked `st {k:"sops",to}` (current strokes, ≤40 KB per message). Joiner `apply("sync")` builds `G` as a non-host and shows the game screen. Host leaving still ends the game for others. Verified with a two-page BroadcastChannel fake room: score 518 kept after disconnect+rejoin, strokes redrawn.
- Edge: if the *drawer* reconnects before the host sees them leave, they come back as a guesser for that turn.

## Added in message 9
- Chat/players panels: `fitBoard()` now caps their height to the visible window (`innerHeight - top - 20`, min 260) and CSS makes them `position:sticky` (>900px), so the guess box is never pushed below the fold. Could not reproduce the user's overflow in headless Chromium (1280x600 … 1920x969 all fit); if it persists ask for window size/browser.
- Default colour is now pure red: `hsv={h:0,s:100,v:100,a:100}`, `col="#ff0000ff"`, slider HTML defaults 100/100.
- Email confirmation: code already logs the user straight in when Supabase returns a session (`signUp` in accounts.js). It is a **Supabase dashboard setting**: Authentication → Sign In / Providers → Email → turn off "Confirm email" (also consider turning off "Secure email change" so guest→account upgrades don't need email confirmation).

## Added in message 10
- **Theme upload fix:** all of `styles/default.css` is now inside `@layer base`, so uploaded (unlayered) theme rules always win, including over `#id` rules and dark-mode colours. `A.sanitizeCss` rewritten for `url()`/`@import`: it used to replace quoted `data:`/Google Fonts URLs with `none` and cut Google Fonts imports at `;`, which could swallow the next rule. Style dialog now reports "No usable CSS rules" and allows re-picking the same file. User's own theme file not seen; if still broken, ask for it.
- **Home:** two columns (profile/join/create | achievements). **Lobby:** two columns (In the room + name/Start | Room settings, dropdowns 2x2 in `.sets`). Single column under 760px. Wrapper class `.cols`.
- Checked in headless Chromium (file://, no Supabase) at 1280 and 390 wide.

## Added in message 12
- **Theming tokens:** borders, corners, shadows, type scale/weights, background tiling, component colours, player colours (`CO` in game.js is now `var(--p1..p8)`), tilt and layout widths are variables at the top of the `@layer base` in `default.css`. Former inline styles in index.html moved into CSS. Default look verified pixel-identical (12 screenshots, headless Chromium). Pastel theme now applies its 2px border/radius to more elements. Keep new CSS on tokens.
- Theme limit raised to 500,000 chars; existing Supabase projects need `supabase/upgrade-theme-size.sql` run once (until then, themes over 60,000 stay on that device only).
- New `themes/flat-mono.css` (variables-only reskin). Style dialog template lists every setting.
- Still fixed by design: white drawing canvas, font/image hosts restriction (Google Fonts or data: only). Minor pre-existing: hidden toast peeks at the bottom edge.

## Added in message 13
- **Brush size** is now `brush` (2–40, default 6) changed with the mouse wheel over the board while drawing (no slider). A round cursor `#bcur` (outlined black+white, sized to brush × canvas scale, ×2 for eraser) follows the pointer; native cursor hidden while drawing, crosshair for Fill, hidden for touch. `updBrush()` is called from `setTool/setTools/resize`. Toolbar shows `Brush N`.
- **Host = room creator.** `Create room` passes `creator=true` → presence `c:1`; `roster()` sorts creator first, then by `t`. `t` is now a logical join order: on join it becomes `max(Date.now(), max other t + 1)` (adapter waits ≤2s for the first presence sync), so clock skew no longer reorders joiners.
- **Host takeover (game keeps going).** On every client `electHost()` runs from `onPeers`; if `G.host` is no longer present, the first player in `G.ps` order who is present becomes host (`takeOver()`): marks absent players gone, rebuilds timers/state per phase (choose → `hTurn()` again; draw → `resumeDraw()` rebuilds `t0/order/gains/hs`, asks the drawer for the word via `st needword` → drawer replies on topic `pick {w,resync:1}`; if the drawer is gone the turn ends without scoring; end → `hNext` after 5s), announces `st {k:"host"}` 6×, then re-broadcasts `ps`. Old host that reconnects yields on a `host` message. `pub()` now includes `first`; `sync` includes `pool`. Joiners accept `sync` from `d.host`; lobby join button shows when any peer has presence `g`.
- **Settings are sliders:** rounds 1–10 (default 3), drawing time 30–240 step 10 (default 80), word options 2–6 (default 3), pick time 5–15 step 5 (default 15), with `output` labels (`#rdsO #dtO #pnO #ptO`, `syncOut()`).
- **Colour swatches:** 12 fixed default swatches (`#dsw`, `DEF` in game.js) beside the HSV sliders (sliders now one column); recents capped at 2 (`#rec`, localStorage `aa-recent`; colours equal to a default are not added).
- Untested here: realtime behaviour (no Supabase). Only `node --check` and an id cross-check. Test: 3 browsers, creator closes tab mid-turn.

## Added in message 14
- **Room settings layout:** `.sets` is `repeat(2,minmax(0,1fr))`, slider `output`s have a fixed `4.4ch` tabular width (value text changing width used to resize the slider under the cursor = the "shiver"), inputs/textarea in `#lobby .box` are `width:100%` (textarea used to overflow the panel).
- **Swatches:** colour is now a background layer on the single `<button>` (`linear-gradient(var(--c)…)` over the checkerboard); no child `<i>`, no `overflow:hidden` clipping (the clipped child could fail to paint, e.g. after the `.on` transform). Same for `#cprev`.
- **Display name vs account name:** account name = `profiles.display_name` (set at sign-up / guest start, edited in the profile modal, relabelled "Account name"). In-game name = new `profiles.game_name` (nullable), edited in the lobby `#nm` input (debounced 450 ms, blur/Enter, 2–14 chars; invalid reverts). `AA.gname()` = `profile.game_name` || localStorage `aa-gn:<uid>` || account name; `AA.setGameName(v)` saves both (DB write ignored if the column is missing). Works for guests (they have a profile row). Presence `n` and the host's `ps` list use it. **Existing projects must run `supabase/upgrade-game-name.sql` once** (new installs get it from `schema.sql`).
- **Tiered achievements:** 10 families x 5 tiers (Bronze..Diamond) defined in `FAM` in accounts.js: hunter (correct guesses), first (first-to-guess), streak, speed (fastest guess, lower is better, `low:true`), artist (perfect rounds), sketchy (turns drawn), champion, regular, roller (best game score), points (total). Levels are derived from cumulative `player_stats` (`level(f,stats)`), so nothing can be lost; `recordGame` toasts every newly reached tier and upserts `family:level` rows into `achievements` (old keys like `first_blood` are ignored). Home cards show tier badge, progress bar and next target; hover shows all tier names. Tier colours: `.achv.t1..t5` (`--tc`).
- **Word list (done, message 15):** `js/words.js` (`window.AA_WORDS`, 3,691 words/phrases from the user's `English_words.csv`, a skribbl.io-style list) loaded before `game.js`; `WORDS` in game.js uses it (inline 90-word list only as fallback). Normalised at build time: lowercase, letters/digits/space/hyphen only (so "Mr. Bean" -> `mr bean`, "AC/DC" -> `acdc`, "skribbl.io" -> `skribblio`), deduped, <=24 chars. Not filtered for mature/pop-culture words. To change the list, regenerate `words.js` (same format).

## Not done / caveats
- **Not tested against a live Supabase project** (no network/keys here). Only `node --check` syntax checks and an id cross-check were run. First thing to do after setup: two browsers, one room code.
- Stats/achievements and room sender ids are client-trusted (see README).
- Email confirmation setting in Supabase affects sign-up flow.
- Players can't join a game mid-way (they wait in lobby; "game in progress" note).
- Ideas: guest/anonymous login, leaderboard page, server-side stat validation (Postgres function), private channels, rejoin.

## User preferences / style
Short, direct changes; iterates visually. Default look = Neo-brutalism with hand-lettered text. Wants a handoff md updated every message.

## Added in message 21
- **Resizable game panels (>900px wide):** `#splL`/`#splR` splitters (drag, arrow keys, double-click resets) set `--players-w`/`--chat-w` on `#game`; `#grip` (bottom-right of the board) sets board width (double-click = fit window again). Saved in localStorage `aa-layout` `{pw,cw,cv}`; logic in `applyLay()`/`drag()`/`fitBoard()` in game.js. Under 1250px the default side widths are narrower (172/250).
- **Podium:** `.pod .pb` blocks sized by content (names wrap, nothing clipped), medals, players 4+ listed in `.rest`; "Back to lobby" sits above that list. `.ov` content scrolls instead of being cut off.
- **Randomness:** `rint(n)` = crypto `getRandomValues` with rejection sampling; used for word choices, auto-pick and room codes. `drawWords()` draws distinct words and skips ones already played (`seenWords`, filled from every client's `end` message, cleared when the pool is used up).
- **Fill tool:** tolerance 72 and the anti-aliased edge pixels around the filled area are re-tinted (blend of paper and line colour), so no pale halo; pockets behind thin lines are not leaked into. Also fixed an endless loop when filling with a colour very close to the area's colour.
- **Phones/tablets:** layout under 900px is one column (board, chat, players strip), tools hidden for guessers; coarse-pointer rules (44px targets, 16px inputs, brush-size slider `#bszr` since there is no wheel, bigger swatches); palm rejection (touch ignored for 60s after a stylus stroke); landscape phones limit the board to the window height; safe-area padding. Verified in headless Chromium at 390x844, 820x1180, 1024x768, 844x390 with real touch events. **Not tested on real iOS/Android devices.**

## Change log
- Message 21: resizable panels, podium fix, crypto randomizer, better fill, iPad/mobile support (see above).
- Message 20: added favicon (`favicon.svg`, `favicon-48.png`, `apple-touch-icon.png`) and `<link>`s in index.html head; pink/black pencil tile.
- Message 19: fixed "joiner lands in own room". Cause: hosted Supabase Realtime (since ~March 2026, supabase/realtime#1807) sends presence state only if the join config has `presence.enabled:true`; supabase-js 2.45.4 never sends it. Fix: added it in `js/room-supabase.js`. Keep it if upgrading the library. Reproduced and verified with the real 2.45.4 library against a stand-in websocket server, not the live project.
- Message 18: (a) no focus outline on sliders. (b) Username + password only; username is stored as `<name>@players.artattack.invalid` (`LOGIN_DOMAIN` in config overrides); requires Supabase "Confirm email" OFF; no email password reset; old email accounts log in by typing the email into the Username box. Guest upgrade now does `signUp` and copies profile + stats to the new user (avoids supabase/auth issue 2847 with `updateUser`). (c) Custom words: .csv/.txt upload or drop, split on comma/newline/semicolon/tab, up to 2000 words / 20,000 chars. (d) Fainter dark-mode tile. Tested with a fake Supabase in Chromium only; not against the live project.
- Message 17: settings sliders rebuilt: value printed on the knob (`--knob`, `--knob-bg`, `--knob-text`, `--track-h`; `syncOut()` sets `--p`), column bleed fixed (`.sets label` column is `minmax(0,1fr)`). Verified in headless Chromium at 1280/1000/780/390 (not Firefox or live Supabase). Changed only `js/game.js` `syncOut`, `styles/default.css`.
- Message 16: **bug fix.** The message-15 zip shipped a truncated `js/game.js` (1.2 KB; a splice dropped everything after the `WORDS` line), so Join/Create/Practice did nothing. Restored `game.js` from the user's original upload and reapplied the message-14 and message-15 edits (display-name handlers, swatch button without `<i>`, `window.AA_WORDS`). Verified in headless Chromium: home buttons open the lobby; two-page fake room starts a game, strokes sync, rejoin keeps points. Lesson: after scripted edits check file size, not just `node --check`.
- Message 15: CSV word list added (`js/words.js`, 3,691 words).
- Message 14: settings layout + shiver fix, swatch fix, display name (needs SQL), tiered achievements; CSV word pool pending the file.
- Message 13: brush wheel + cursor, creator-first host with takeover, settings sliders, fixed swatches + 2 recents (see above).
- Message 12: maximised theming flexibility (see above). Needs commit/push and the SQL upgrade.
- Message 11: user asked how flexible theming is (answered, no code change). Full reskins work via selectors; variables alone are partial because many borders/radii/shadows in default.css are hardcoded. Offered to move them to tokens.
- Message 10: theme upload fix, two-column home and lobby (see above). Needs commit/push.
- Message 9: chat fit hardening, default colour red (S/V max), email-confirmation answer (dashboard setting).
- Message 8: user got "fatal: not a git repository" running git in the wrong folder (new unzipped copy has no `.git`). Repo is `github.com/Nithen-Aswath/Art-Attack` (local clone was `~/Downloads/art-attack`). Told them to copy the new files over the existing clone, or re-clone, then commit/push.
- Message 7: fit game screen to window, room code in bar, join/rejoin game in progress (see above).
- Message 6: login now reaches Supabase but returns "Invalid path specified in request URL" = `SUPABASE_URL` in `config.js` has an extra path or trailing slash (e.g. `/rest/v1/`). Fix: URL must be only `https://<ref>.supabase.co`. `accounts.js` now normalises it to its origin (needs pushing).
- Message 5: user pushed `config.js` to GitHub (commit d7cbf12 on main, succeeded; CRLF warning harmless). `HANDOFF.md` and `js/accounts.js` (diagnostics) still local/unpushed. Network error not yet re-tested after redeploy.
- Message 4: user asked how to push only `config.js` to GitHub (answered with git commands; no code change).
- Message 3: network-error diagnostics (see above). Handoff updated.
- Message 2 (this one): stylus pressure + guest login (see above). Docs updated.
- Message 1: split single-file artifact into a deployable project; added Supabase accounts/profile, realtime adapter, theme upload + THEMING.md, achievements, first-guess streak + perfect-artist scoring, icon tool buttons.
