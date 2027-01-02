// Same values as the CSS tokens at the top of mp.css. Use these only where CSS variables cannot reach (WebGL, SVG attributes).
export const BRAND = { obsidian: "#0F0E0D", ivory: "#EFEAE2", copper: "#CF9B6F" } as const
export const TINT = { surface: "#171513", surface2: "#1E1B18", surface3: "#26221E", line: "#3A342E", haze: "#5A4A3C" } as const
export const AURORA_STOPS = [TINT.surface2, TINT.haze, TINT.surface3]
