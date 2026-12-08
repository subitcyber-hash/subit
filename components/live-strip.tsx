"use client"

import { useEffect, useState } from "react"

// Thin glass strip under the hero buttons: Bangladesh local time + the song playing on the site's music player.
// Time is computed after mount (so server/client HTML match). The seconds tick only re-renders this tiny component.

type Track = { title: string; artist: string; playing: boolean; muted: boolean }

const CSS = `
.ls{display:inline-flex;align-items:center;gap:14px;max-width:min(92vw,520px);padding:8px 16px;border-radius:999px;font-size:12px;letter-spacing:.04em;color:rgba(255,255,255,.62)}
.ls-sep{width:1px;height:14px;background:rgba(255,255,255,.18);flex:none}
.ls-time{font-variant-numeric:tabular-nums;white-space:nowrap}
.ls-time b{color:rgba(255,255,255,.9);font-weight:600}
.ls-song{display:flex;align-items:center;gap:8px;min-width:0}
.ls-song span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ls-song em{font-style:normal;color:rgba(255,255,255,.9)}
.ls-eq{display:inline-flex;align-items:flex-end;gap:2px;height:12px;flex:none}
.ls-eq i{width:2px;height:100%;border-radius:1px;background:var(--site-accent);transform-origin:bottom;transform:scaleY(.25)}
.ls-eq.on i{animation:ls-eq .9s ease-in-out infinite}
.ls-eq.on i:nth-child(2){animation-delay:.18s}
.ls-eq.on i:nth-child(3){animation-delay:.36s}
@keyframes ls-eq{0%,100%{transform:scaleY(.25)}50%{transform:scaleY(1)}}
@media (max-width:520px){.ls{gap:10px;padding:7px 12px;font-size:11px}.ls-city{display:none}}
@media (prefers-reduced-motion:reduce){.ls-eq.on i{animation:none;transform:scaleY(.7)}}
`

function dhakaTime(d: Date) {
  return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(d)
}

export function LiveStrip() {
  const [time, setTime] = useState<string | null>(null)
  const [track, setTrack] = useState<Track | null>(null)

  useEffect(() => {
    const tick = () => setTime(dhakaTime(new Date()))
    tick()
    const id = window.setInterval(tick, 1000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    const w = window as unknown as { __subitTrack?: Track }
    if (w.__subitTrack) setTrack(w.__subitTrack)
    const on = (e: Event) => setTrack((e as CustomEvent<Track>).detail)
    window.addEventListener("subit:track", on)
    return () => window.removeEventListener("subit:track", on)
  }, [])

  const audible = !!track && track.playing && !track.muted
  const label = !track ? "" : audible ? "Now playing" : track.playing ? "Playing (muted)" : "Paused"

  return (
    <>
      <style>{CSS}</style>
      <div className="ls glass-light" style={{ minHeight: 34 }}>
        <span className="ls-time" aria-label="Local time in Bangladesh">
          <span className="ls-city">Barishal · </span>
          <b>{time ?? "--:--:--"}</b>
        </span>
        {track && (
          <>
            <span className="ls-sep" aria-hidden="true" />
            <span className="ls-song" title={`${label}: ${track.title} — ${track.artist}`}>
              <span className={`ls-eq${audible ? " on" : ""}`} aria-hidden="true"><i /><i /><i /></span>
              <span>
                {label} · <em>{track.title}</em> — {track.artist}
              </span>
            </span>
          </>
        )}
      </div>
    </>
  )
}
