"use client"

import { useCallback, useEffect, useRef, useState } from "react"

// Katana-slash title: a white blade streak cuts diagonally through the title, the two halves jolt apart with a
// flash, then snap back together. Plays once when the hero appears; click the title to replay.
// Pure CSS animation (transform / opacity / stroke-dashoffset), so it costs nothing while idle.

const CSS = `
.sl{position:relative;display:inline-block;cursor:pointer;-webkit-tap-highlight-color:transparent}
.sl-a,.sl-b{display:block;will-change:transform}
.sl-a{clip-path:polygon(-12% -40%,72.8% -40%,27.2% 140%,-12% 140%)}
.sl-b{position:absolute;inset:0;clip-path:polygon(72.8% -40%,112% -40%,112% 140%,27.2% 140%)}
.sl-svg{position:absolute;left:-12%;top:-40%;width:124%;height:180%;overflow:visible;pointer-events:none}
.sl-line{stroke-dasharray:1;stroke-dashoffset:1;opacity:0}
.sl.go .sl-line{animation:sl-draw 1.5s linear both}
.sl.go .sl-a{animation:sl-a 1.5s cubic-bezier(.2,.9,.2,1) both}
.sl.go .sl-b{animation:sl-b 1.5s cubic-bezier(.2,.9,.2,1) both}
@keyframes sl-draw{
  0%{stroke-dashoffset:1;opacity:1}
  16%{stroke-dashoffset:0;opacity:1}
  38%{stroke-dashoffset:0;opacity:.9}
  70%,100%{stroke-dashoffset:0;opacity:0}
}
@keyframes sl-a{
  0%,15%{transform:none;filter:none}
  19%{transform:translate(-16px,-6px) rotate(-1.6deg);filter:brightness(2.2)}
  50%{transform:translate(-14px,-5px) rotate(-1.3deg);filter:brightness(1.2)}
  100%{transform:none;filter:none}
}
@keyframes sl-b{
  0%,15%{transform:none;filter:none}
  19%{transform:translate(16px,6px) rotate(1.6deg);filter:brightness(2.2)}
  50%{transform:translate(14px,5px) rotate(1.3deg);filter:brightness(1.2)}
  100%{transform:none;filter:none}
}
@media (prefers-reduced-motion:reduce){.sl.go .sl-line,.sl.go .sl-a,.sl.go .sl-b{animation:none}.sl-line{display:none}}
`

export function SlashTitle({ children, delay = 1100 }: { children: string; delay?: number }) {
  const [go, setGo] = useState(false)
  const busy = useRef(false)
  const timers = useRef<number[]>([])

  const play = useCallback(() => {
    if (busy.current) return
    busy.current = true
    setGo(false)
    // restart the CSS animation: drop the class for a frame, then add it back
    timers.current.push(window.setTimeout(() => setGo(true), 30))
    timers.current.push(window.setTimeout(() => { busy.current = false; setGo(false) }, 1700))
  }, [])

  useEffect(() => {
    const t = window.setTimeout(play, delay)
    const ts = timers.current
    return () => {
      window.clearTimeout(t)
      ts.forEach(clearTimeout)
    }
  }, [play, delay])

  return (
    <>
      <style>{CSS}</style>
      <span className={`sl${go ? " go" : ""}`} onClick={play} title="Click for a slash ⚔️">
        <span className="sl-a">{children}</span>
        <span className="sl-b" aria-hidden="true">{children}</span>
        <svg className="sl-svg" aria-hidden="true" focusable="false">
          {/* blade glow, then the white core */}
          <line className="sl-line" x1="72.8%" y1="-30%" x2="27.2%" y2="130%" pathLength="1" stroke="rgb(205,32,38)" strokeWidth="9" strokeLinecap="round" style={{ filter: "blur(5px)" }} />
          <line className="sl-line" x1="72.8%" y1="-30%" x2="27.2%" y2="130%" pathLength="1" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" style={{ filter: "drop-shadow(0 0 6px #fff)" }} />
        </svg>
      </span>
    </>
  )
}
