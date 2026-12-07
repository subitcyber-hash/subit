"use client"

import { useState } from "react"

// A little Christmas tree that lives in the bottom-left corner: twinkling lights, a glowing star, gifts.
// Click it to switch the lights on/off. Pure SVG + CSS (transform/opacity only), paused for reduced motion.

const LIGHTS: [number, number, string][] = [
  [60, 42, "#ff5d73"], [48, 62, "#ffd166"], [72, 64, "#5cc8ff"], [38, 88, "#b8a1ff"], [60, 86, "#ff5d73"],
  [82, 90, "#ffd166"], [30, 116, "#5cc8ff"], [50, 112, "#ff5d73"], [72, 114, "#b8a1ff"], [92, 118, "#ffd166"],
  [24, 142, "#ffd166"], [46, 140, "#5cc8ff"], [68, 142, "#ff5d73"], [90, 140, "#b8a1ff"], [102, 146, "#5cc8ff"],
]

const CSS = `
.xt{position:fixed;left:16px;bottom:12px;z-index:40;width:160px;padding:0;border:0;background:transparent;cursor:pointer;-webkit-tap-highlight-color:transparent;filter:drop-shadow(0 6px 14px rgba(0,0,0,.5))}
.xt svg{display:block;width:100%;height:auto;overflow:visible}
.xt-tree{transform-origin:60px 160px;animation:xt-sway 6s ease-in-out infinite}
.xt-l{animation:xt-twinkle 1.8s ease-in-out infinite}
.xt-star{transform-origin:60px 14px;animation:xt-pulse 2.4s ease-in-out infinite}
.xt[data-off="1"] .xt-l{animation:none;opacity:.18}
.xt[data-off="1"] .xt-star{animation:none;opacity:.35}
.xt:focus-visible{outline:2px solid var(--site-accent);outline-offset:4px;border-radius:12px}
@keyframes xt-sway{0%,100%{transform:rotate(-1.2deg)}50%{transform:rotate(1.2deg)}}
@keyframes xt-twinkle{0%,100%{opacity:.25}50%{opacity:1}}
@keyframes xt-pulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.18);opacity:1}}
@media (max-width:640px){.xt{width:104px;left:8px;bottom:8px}}
@media print{.xt{display:none}}
@media (prefers-reduced-motion:reduce){.xt-tree,.xt-l,.xt-star{animation:none}.xt-l{opacity:.9}}
`

export function ChristmasTree() {
  const [off, setOff] = useState(false)
  return (
    <>
      <style>{CSS}</style>
      <button type="button" className="xt" data-off={off ? "1" : "0"} data-nosfx onClick={() => setOff((v) => !v)} aria-label={off ? "Turn the tree lights on" : "Turn the tree lights off"} title="Merry Christmas 🎄">
        <svg viewBox="0 0 120 180" aria-hidden="true">
          <g className="xt-tree">
            <rect x="52" y="148" width="16" height="16" rx="2" fill="#6b4226" />
            <path d="M60 22 L92 70 H76 L106 112 H88 L116 152 H4 L32 112 H14 L44 70 H28 Z" fill="#0f6b3a" stroke="#0a4a29" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M60 22 L76 70 L60 70 Z M76 70 L88 112 L74 112 Z M88 112 L116 152 L96 152 Z" fill="#1a8f4f" opacity=".55" />
            <path d="M16 118 Q40 128 60 120 T104 118" fill="none" stroke="#ffd166" strokeWidth="1.6" opacity=".7" strokeDasharray="2 4" />
            {LIGHTS.map(([x, y, c], i) => (
              <circle key={i} className="xt-l" cx={x} cy={y} r="3.2" fill={c} style={{ animationDelay: `${(i % 5) * 0.35}s`, filter: `drop-shadow(0 0 4px ${c})` }} />
            ))}
            <path className="xt-star" d="M60 4 L64 14 L75 15 L66.500 21.500 L69.500 32 L60 26 L50.500 32 L53.500 21.500 L45 15 L56 14 Z" fill="#ffd166" style={{ filter: "drop-shadow(0 0 8px #ffd166)" }} />
          </g>
          <rect x="6" y="156" width="22" height="18" rx="2" fill="#ff5d73" />
          <path d="M17 156v18M6 165h22" stroke="#ffd166" strokeWidth="2.5" />
          <rect x="88" y="160" width="26" height="14" rx="2" fill="#5cc8ff" />
          <path d="M101 160v14M88 167h26" stroke="#fff" strokeWidth="2.5" opacity=".9" />
        </svg>
      </button>
    </>
  )
}
