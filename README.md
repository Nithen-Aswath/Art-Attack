# Art Attack

Multiplayer draw-and-guess game. Static site (no build step): HTML + CSS + JS, with **Supabase** for accounts, profiles, stats/achievements and realtime rooms, hosted on **GitHub → Vercel**.

## 1. Supabase (≈5 min)
1. Create a project at supabase.com.
2. **SQL editor** → paste and run `supabase/schema.sql` (tables, row-level security, avatar bucket, signup trigger).
3. **Authentication → Providers → Email**: enabled, with "Confirm email" turned **off** (required). Players sign up with a username only; it is stored as a placeholder address that can't receive mail, so there is no email password reset.
4. **Project Settings → API**: copy the *Project URL* and the *anon public* key into `config.js` (copy `config.example.js`). The anon key is meant to be public; RLS protects the data. Never put the `service_role` key here.
5. **Guest play (optional):** Authentication → Sign In / Providers → turn on **Allow anonymous sign-ins**. Guests pick a name and play instantly; in their profile they can add a username + password to keep the account. Guests lose the account if they sign out or clear site data, and unused guest users pile up in Auth → Users (delete them occasionally).
6. Realtime (broadcast + presence) works out of the box. Rooms are channels named `art-attack:<CODE>`.

## 2. GitHub
```
git init && git add . && git commit -m "Art Attack"
git branch -M main && git remote add origin https://github.com/<you>/art-attack.git && git push -u origin main
```
`config.js` contains only public values, so it may be committed.

## 3. Vercel
1. vercel.com → **Add New → Project** → import the repo.
2. Framework preset **Other**, no build command, no output directory (root). Deploy.
3. Back in Supabase: **Authentication → URL Configuration**: set *Site URL* to your Vercel URL (add it to Redirect URLs too).
4. Share `https://<your-app>.vercel.app/?room=ABCD` to invite friends, or give them the code.

## Local test
`npx serve .` then open the printed URL.

## Stylus
When a pen is detected (hover or touch with a stylus), a **Pen pressure** checkbox appears under the tools. With it on, stroke width follows pressure (15%–100% of the brush size); mouse and finger strokes stay constant width. Pressure is sent with each point so other players see the same stroke.

## How it works
- `js/accounts.js`: login/sign-up, profile (display name, pfp upload to the `avatars` bucket, password), stats + achievements, site themes.
- `js/room-supabase.js`: wraps a Supabase Realtime channel as `emit/on/presence/peers/onPeers`.
- `js/game.js`: the game. The earliest joiner of a room is the host and runs scoring/timers; others send guesses and drawing strokes.
- `styles/default.css` (Neo-brutalism) + user theme overlay: see `THEMING.md`.

## Scoring
Guesser: speed (≤400) + order (+100/+60/+30, then +10) + guess streak (+25/turn, max +100) + **first-guess streak** (+50 per consecutive turn you were first, from the 2nd, max +200) + no-hint bonus (+20).
Artist: average guess speed + 40 per correct guesser + 60 if everyone guessed + **Perfect Artist +120** (everyone guessed before any hint appeared).

## Known limits
- Clients are trusted: stats and achievements are written by the browser (RLS stops writing *other* people's rows, but a player could fake their own). Room messages carry a sender id that a determined user could spoof. Fine for friends, not for competitive/ranked play.
- Room codes are the only access control; anyone with the code can join.
- Free-tier Supabase Realtime has message-rate limits (the client throttles to 30 events/s); keep rooms to ~8 players.


## Upgrading an existing Supabase project
Run these in the SQL editor if you set the project up earlier: `supabase/upgrade-theme-size.sql` (bigger themes) and `supabase/upgrade-game-name.sql` (separate in-game display name).
