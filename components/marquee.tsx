const WORDS = ["Memes", "Art", "Code", "Edits", "Anime", "Gaming", "Football", "Good Vibes"]

const CSS = `
.mq{position:relative;overflow:hidden;border-block:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.02);
  -webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}
.mq-track{display:flex;width:max-content;animation:mq-scroll 38s linear infinite}
.mq:hover .mq-track{animation-play-state:paused}
.mq-set{display:flex;flex:none;align-items:center;gap:2.5rem;padding:1.1rem 1.25rem}
.mq-w{font-weight:800;text-transform:uppercase;letter-spacing:.06em;font-size:clamp(1.6rem,4.2vw,3rem);line-height:1;white-space:nowrap;
  color:transparent;-webkit-text-stroke:1px rgba(255,255,255,.5)}
.mq-w.f{color:var(--site-accent);-webkit-text-stroke:0}
.mq-s{flex:none;color:var(--site-accent);opacity:.8;font-size:1.1rem}
@keyframes mq-scroll{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){.mq-track{animation:none}}
`

// Slow scrolling keyword strip between Hero and About (pure CSS, pauses on hover, still with reduced motion).
export function Marquee() {
  const set = (k: number) => (
    <div className="mq-set" key={k}>
      {WORDS.map((w, i) => (
        <span key={w} style={{ display: "contents" }}>
          <span className={`mq-w${i % 2 ? " f" : ""}`}>{w}</span>
          <span className="mq-s" aria-hidden>✦</span>
        </span>
      ))}
    </div>
  )
  return (
    <div className="mq" role="presentation" aria-hidden>
      <style>{CSS}</style>
      <div className="mq-track">
        {set(1)}
        {set(2)}
      </div>
    </div>
  )
}
