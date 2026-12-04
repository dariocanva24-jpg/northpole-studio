# DESIGN.md — NorthPole & Oriente Studio

## Direction & Concept
**Royal Magic (Midnight Velvet & Engraved Brass):** A nocturnal, candlelit keepsake atelier. Parents open it on a smartphone at 11:30 PM on Christmas Eve or January 5th; every control must feel effortless with one thumb while evoking heirloom parchment, crimson sealing wax, and warm gilded brass.

## Modes
- **Landing:** Persuade — fast emotional hook, live cultural switch (`ES` = Papá Noel + Reyes Magos, `EN` = Santa Claus), clear Demo Mode + Access Code entry.
- **Command Center (Modules A, C, D):** Operate — 45-second flow, shared child profile, large `48px+` touch targets, `16px` inputs (no iOS zoom).
- **Child Radar & Letter (Module B) + QR Verification:** Experience — full-bleed starry sky, zero parent chrome, tactile wax seal reveal.

## Color Tokens
- `--bg-canvas`: `#0B132B` (Midnight Navy — primary background)
- `--bg-surface`: `#121E3D` (Elevated Velvet Card)
- `--bg-surface-hover`: `#192952` (Interactive surface / active tab)
- `--gold-primary`: `#D4AF37` (Metallic Gold — borders, crests, primary CTA gradient base)
- `--gold-readable`: `#F3D97E` (High-contrast Champagne Gold — `>= 4.5:1` for small labels on `#0B132B`)
- `--ivory-text`: `#F8F5EE` (Warm Ivory — primary readable text, `>= 14:1` on `#0B132B`)
- `--ivory-muted`: `#B8C2D9` (Cool Starlight — secondary descriptions, `>= 7:1` on `#0B132B`)
- `--wax-crimson`: `#9E1B24` (Royal Wax Seal & festive accents)
- `--emerald-verified`: `#22C55E` (QR verification / radar lock)
- `--parchment-light`: `#F6EED9` / `--parchment-edge`: `#E5D3A7` (Certificate & letter paper)

## Typography
- **Display / Ceremonial:** `Cinzel` (weights 500, 600, 700) — titles, seals, crests.
- **Calligraphy / Letters:** `Cormorant Garamond` (weights 400, 600, italic) — letter body & certificate quotes.
- **UI / Controls:** `Plus Jakarta Sans` (weights 400, 500, 600, 700) — crisp mobile readability, `tabular-nums` for radar telemetry.

## Spacing, Targets & Motion
- Base scale: `4 / 8 / 12 / 16 / 24 / 32 / 48` px.
- Minimum touch target: `44px × 44px` (`48px` primary buttons).
- Inputs: `16px` font size minimum to prevent iOS Safari auto-zoom.
- Icons: `lucide-react` uniform `1.75px` stroke + bespoke SVG crests. Zero emojis as UI icons.
- Motion: `160–240ms cubic-bezier(0.2, 0, 0, 1)` for UI transitions; `prefers-reduced-motion` pauses snowfall and replaces spatial movement with crossfades.
