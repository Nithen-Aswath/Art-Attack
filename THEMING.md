# Theming guide (for future Claude agents)

Art Attack can be restyled by the player at runtime: **🎨 Style → upload a `.css` file**. The file is sanitised and injected as `<style id="user-theme">` *after* `styles/default.css`, and `default.css` sits in `@layer base`, so **any theme rule beats any default rule**, whatever the specificity (a plain `:root` also overrides the default dark colours). The default look is Neo-brutalism (thick borders, hard shadows, hand-lettered fonts, doodle background). Players can reset to it any time. The chosen theme is saved in `localStorage` (`aa-style`) and, when logged in, in `profiles.theme_css` (max 60 KB).

## Task: "make a theme for this site"
1. Write ONE plain `.css` file. First line: `/* theme: Your Theme Name */` (shown in the UI).
2. Start from `themes/pastel-sketch.css` or the template in the Style dialog ("Download template").
3. **Prefer variables.** Setting the tokens below restyles almost everything. Only add selector rules for things variables cannot express.
4. Always define the dark variant too: `:root[data-theme=dark]{...}`. The site toggles `data-theme="light|dark"` on `<html>` (default light).
5. Test: apply it to the site on the home, lobby and game screens, both modes (see checklist).

## Design tokens (all defined on `:root`)
| Variable | Meaning (default) |
|---|---|
| `--bg` | page background colour (#eadfb4) |
| `--tile` | background image layered over `--bg` (doodle pattern). Use `none` or `url(data:image/...)` |
| `--paper` | surface colour of panels/inputs (#fff) |
| `--bk` | ink: text, borders, shadows (#111; light in dark mode) |
| `--on` | text colour ON coloured fills (buttons, chips, banners). Keep it dark if fills are light (#111) |
| `--hl` | highlight / toast background |
| `--ovl` | overlay + modal backdrop (use an alpha colour, e.g. `#eadfb4f2`) |
| `--dis`, `--priv` | disabled-field fill, private-chat fill |
| `--err` | error text |
| `--pk --mt --bl --or --lv --lm --rd` | accents: pink, mint, blue, orange, lavender, lime, red. Used for buttons, chips, status colours (`--rd` = Stop/danger, `--lm` = correct, `--mt` = confirm buttons, `--bl` = secondary buttons) |
| `--font-body`, `--font-display`, `--font-logo` | font stacks: body text, big words (clock, hint letters, headings), logo/word box |
| `--bw` | border width (3px) |
| `--rad`, `--rad-s` | corner radius for panels / small controls (12px / 10px) |
| `--sh`, `--sh-s` | box-shadow for panels / buttons (`5px 5px 0 var(--bk)` / `4px 4px 0 var(--bk)`) |

Fonts: base page loads Patrick Hand, Caveat Brush, Bricolage Grotesque. A theme may also `@import url(https://fonts.googleapis.com/...)` (that host only) or use `@font-face` with `data:` URLs, or system fonts.

## Stable selectors (safe to target)
Screens (`<body data-screen="auth|home|lobby|game">`): `#auth`, `#home`, `#lobby`, `#game`.
Common: `.top`, `#theme`, `#styleBtn`, `#meBtn`, `.logo`, `.box` (panel), `.btn` (+ `.g` green, `.b` blue), `.tb` (small tool button, `.on` = selected), `input`, `select`, `textarea`, `label`, `.modal`, `#toast`, `.avbig`, `.achv` (+ `.lock`).
Home and lobby: `.cols` (two-column grid; each child is a `.box`). Lobby settings dropdowns: `.sets`.
Lobby: `.gst` (guest login row), `#roomline`, `#roster .chip`, `#why`, `#hostnote`, `#go`.
Game: `#players .pl` (+ `.draw` artist, `.ok` guessed, `.gone` left) with `.av`; `#bar`, `#clock` (`#cb` bar, `.low`), `#hint .lt` (+ `.fx` for spaces/dashes), `#rd`, `#skip`, `#stop`; `#wrap` (canvas frame), `#cv`, `.ov` (+ `.on`; between-turn overlay), `.word`, `.choices .btn`, `table td.n`, `.pod div`; `#tools`, `#prsl` (pen-pressure toggle, hidden until a stylus is seen), `#cp` (colour picker), `#cprev`, `input.cs` (sliders, track set by `--g`), `#rec button` (recent swatches); `#chat`, `#log` with `.sys .ok .near .priv`, `#f`, `#gi`.

## Rules
- **Do not** hide, resize to zero, or cover `#cv`, `#hint`, `#clock`, `#log`, `#gi`, `#go`, `.ov`: they carry gameplay. The drawing surface is always white (drawn in JS); do not rely on recolouring it.
- Keep text contrast readable (WCAG AA) in light and dark. Keep `--on` readable on every accent fill.
- Don't use `position:fixed/absolute` overlays that block clicks. No `!important` wars with `[hidden]` (`[hidden]{display:none!important}` must keep working).
- The sanitiser removes: `<style>` tags, `@import` from hosts other than fonts.googleapis.com, any `url()` that is not `data:image/*`, `data:font/*` or Google Fonts, `expression()`, `behavior:`, `-moz-binding`, `javascript:`. Max 100 KB. No JavaScript, ever. Everything must be CSS.
- Don't depend on the DOM order; selectors above are the contract. If you need a new hook, add it to the HTML/JS (and this file) rather than using brittle `:nth-child` chains.
- Respect `prefers-reduced-motion`; keep animations subtle.

## Testing checklist
1. Home, lobby (host and non-host: disabled controls must look disabled), game (artist and guesser), word-pick overlay, turn-end table, podium, profile modal, style modal, toast.
2. Light and dark (`#theme` button).
3. Narrow viewport (< 900 px): layout collapses to one column.
4. Reset to default must restore Neo-brutalism (the theme is only an overlay).

## Adding a new token
Add the variable with its default to the token layer at the bottom of `styles/default.css`, use it in the rules there, then document it in the table above.
