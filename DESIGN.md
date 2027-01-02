# Subit design system

One source of truth for the site. The tokens live at the top of `components/mp/mp.css` (CSS) and `components/mp/tokens.ts` (WebGL and SVG only). Use the tokens, never raw values.

## 1. Brand colours (3)

| Token | Value | Use |
|---|---|---|
| `--obsidian` | `#0F0E0D` | Page background, text on copper |
| `--ivory` | `#EFEAE2` | Headings and body text (bone) |
| `--copper` | `#CF9B6F` | The accent: buttons, links, current item, progress, focus |

Everything else is a tint of one of these three:

- **Obsidian tints** (surfaces and lines): `--surface #171513`, `--surface-2 #1E1B18`, `--surface-3 #26221E`, `--line #3A342E`, `--haze #5A4A3C` (background glow only).
- **Ivory tint:** `--mute #A39B90` for secondary text.
- **Copper tints:** `--copper-soft #E6C3A1` (code strings), `--copper-deep #B07A4F` (hover).
- **Error only:** `--danger #EA8A8A`.

Rules: copper is used sparingly, one accent per view. Text is always ivory or mute on obsidian or an obsidian tint. Contrast: bone about 15:1, mute about 7:1, copper about 8:1 on obsidian.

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

Change the three values in `.mp { ... }` and `tokens.ts`. Tints follow by hand; keep them in the same warm hue as obsidian.
