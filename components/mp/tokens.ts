// Same values as the CSS tokens at the top of mp.css. Use these only where CSS variables cannot reach (WebGL, SVG attributes).
export const BRAND = { midnight: "#0A0E1A", ivory: "#ECE9E1", gold: "#D4B483" } as const
export const TINT = { surface: "#121A2E", surface2: "#18223A", surface3: "#202C4A", line: "#2A3555", haze: "#3A4A78" } as const
export const AURORA_STOPS = [TINT.surface2, TINT.haze, TINT.surface3]
