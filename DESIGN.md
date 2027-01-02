# Subit design system

One source of truth for the site. The tokens live at the top of `components/mp/mp.css` (CSS) and `components/mp/tokens.ts` (WebGL and SVG only). Use the tokens, never raw values.

## 1. Brand colours (3)

| Token | Value | Use |
|---|---|---|
| `--midnight` | `#0A0E1A` | Page background, text on gold |
| `--ivory` | `#ECE9E1` | Headings and body text |
| `--gold` | `#D4B483` | The accent: buttons, links, current item, progress, focus |

Everything else is a tint of one of these three:

- **Midnight tints** (surfaces and lines): `--surface #121A2E`, `--surface-2 #18223A`, `--surface-3 #202C4A`, `--line #2A3555`, `--haze #3A4A78` (background glow only).
- **Ivory tint:** `--mute #9AA3B8` for secondary text.
- **Gold tints:** `--gold-soft #E8D5B0` (code strings), `--gold-deep #B8975F` (hover).
- **Error only:** `--danger #E8998F`.

Rules: gold is used sparingly, one accent per view. Text is always ivory or mute on midnight or a midnight tint. Contrast: ivory 15.9:1, mute 7.6:1, gold 9.8:1 on midnight.

## 2. Fonts (2)

| Token | Font | Use |
|---|---|---|
| `--display` | Syne, weight 700 | Headlines, project names, logo |
| `--body` | Instrument Sans | Everything else, including buttons, labels and code |

No third font. Code uses Instrument Sans as well.

## 3. Spacing scale (1)

4px base. Use only these steps for padding, margin and gap:

`--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 32 · `--s-7` 48 · `--s-8` 64 · `--s-9` 96 · `--s-10` 128 · `--s-11` 192 · `--s-12` 256

Page gutter: `--pad` = `clamp(--s-5, 5vw, --s-8)`. Fluid gaps may use `clamp(--s-x, vh, --s-y)` with scale steps at both ends.

## Changing the brand

Change the three values in `.mp { ... }` and `tokens.ts`. Tints follow by hand; keep them in the same hue as midnight.
