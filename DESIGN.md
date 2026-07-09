---
version: alpha
name: "Dragon Buddies"
colors:
  paper: "#FFFDF7"
  paper-warm: "#FFF3FA"
  ink: "#3B2E5A"
  ink-soft: "#6B5A8A"
  mute: "#9A8FB5"
  rule: "#F2D9EC"
  accent: "#FF4FA3"
  secondary: "#45C2FF"
  highlight: "#FFD23F"
  cream: "#FFF9EE"
  error: "#F0483F"
typography:
  display: { fontFamily: "Baloo 2" }
  heading: { fontFamily: "Baloo 2" }
  body: { fontFamily: "Nunito" }
rounded:
  sm: "0.75rem"
  md: "1.25rem"
  lg: "2rem"
  xl: "2.75rem"
  full: "9999px"
containers:
  prose: "42rem"
  md: "48rem"
  3xl: "64rem"
  6xl: "80rem"
googleFontsHref: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@400;500;600;700;800&family=Nunito:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400;1,600&display=swap"
---
# Dragon Buddies — design tokens

The YAML frontmatter above is the canonical, machine-read design spec
(format: `references/shared/DESIGN_MD.md`). This body is documentation only
and is never parsed.

## Rainbow Pop — candy-bright joy

Dragon Buddies is a joyful, huggable toy-shop where every baby dragon looks
like a new best friend. The palette keeps creamy-white paper (`#FFFDF7`) as the
canvas so the colors sing, with a soft pink-tinted warm surface (`#FFF3FA`) for
alternating sticker-style card sections.

- **paper / paper-warm** — creamy white and a barely-there candy-pink surface,
  both derived from the approved cream background so the page reads bright and
  clean while sections still pop.
- **ink / ink-soft / mute** — deep grape/charcoal (`#3B2E5A`) for friendly,
  high-contrast text, lightened within the same grape hue for secondary and
  muted copy (never a flat gray).
- **rule** — a pale candy-pink divider tint, keeping borders playful rather than
  clinical.
- **accent** — hot pink (`#FF4FA3`), the primary brand emphasis for big bubbly
  buttons and highlights.
- **secondary / highlight** — sky blue (`#45C2FF`) and sunny yellow (`#FFD23F`)
  bring the rainbow-pop splash wherever a kid looks.
- **error** — a warm friendly red that still fits the candy world.

## Shape & type

Generous rounded corners everywhere: chunky radii from `0.75rem` up to
`2.75rem`, plus a `full` pill for the big huggable buttons. Baloo 2 (rounded,
chunky, playful) carries headings; Nunito (friendly, highly readable) carries
body copy — both loaded via the Google Fonts href above.
