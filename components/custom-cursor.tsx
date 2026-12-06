"use client"

import { useEffect, useRef, useState } from "react"

type Mode = "arrow" | "hand" | "text"

const INTERACTIVE = "a, button, [role='button'], summary, label[for], select, [data-tilt], [data-magnetic]"
const TEXT =
  "input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, [contenteditable='true']"

// macOS-style cursors drawn as inline SVG (white fill, dark outline, soft shadow).
// Each is positioned so its hotspot sits exactly on the pointer.
const SHADOW = "drop-shadow(0 1px 1.5px rgba(0,0,0,.45))"

export function CustomCursor() {
  const elRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [clicking, setClicking] = useState(false)
  const [mode, setMode] = useState<Mode>("arrow")

  useEffect(() => {
    // Touch phones have no cursor: skip everything
    if (navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches) return

    const root = document.documentElement
    const onMove = (e: MouseEvent) => {
      if (elRef.current) elRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`
      setVisible(true)
      // Hide the system arrow only once a real mouse has moved (never on touch)
      root.classList.add("cc-on")
    }
    const onOver = (e: MouseEvent) => {
      const t = e.target as Element | null
      if (!t?.closest) return
      setMode(t.closest(TEXT) ? "text" : t.closest(INTERACTIVE) ? "hand" : "arrow")
    }
    const onDown = () => setClicking(true)
    const onUp = () => setClicking(false)
    const onLeave = () => setVisible(false)
    const onEnter = () => setVisible(true)

    window.addEventListener("mousemove", onMove, { passive: true })
    window.addEventListener("mousedown", onDown)
    window.addEventListener("mouseup", onUp)
    document.addEventListener("mouseover", onOver, { passive: true })
    document.addEventListener("mouseleave", onLeave)
    document.addEventListener("mouseenter", onEnter)

    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mousedown", onDown)
      window.removeEventListener("mouseup", onUp)
      document.removeEventListener("mouseover", onOver)
      document.removeEventListener("mouseleave", onLeave)
      document.removeEventListener("mouseenter", onEnter)
      root.classList.remove("cc-on")
    }
  }, [])

  // Don't render on touch devices
  if (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) return null

  return (
    <div
      ref={elRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-[9999]"
      style={{ opacity: visible ? 1 : 0, transition: "opacity .15s", willChange: "transform" }}
    >
      <div style={{ transform: clicking ? "scale(.92)" : "scale(1)", transition: "transform .1s", transformOrigin: "0 0" }}>
        {mode === "arrow" && (
          // hotspot = tip of the arrow at (0,0)
          <svg width="20" height="26" viewBox="0 0 20 26" style={{ display: "block", filter: SHADOW }}>
            <path
              d="M2 1.5v18.2l4.6-4.3 3.2 7.4 3-1.3-3.2-7.3h6.5z"
              fill="#fff"
              stroke="#111"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {mode === "hand" && (
          // pointing hand; hotspot at the fingertip, so shift the SVG up/left
          <svg width="24" height="26" viewBox="0 0 24 26" style={{ display: "block", filter: SHADOW, marginLeft: -9, marginTop: -2 }}>
            <path
              d="M9 2.2c-1 0-1.8.8-1.8 1.8v9.2l-1.6-1.6c-.7-.7-1.9-.7-2.5 0-.6.6-.6 1.6 0 2.2l5 6.3c.9 1.3 2.4 2 4 2h3.2c2.7 0 4.9-2.2 4.9-4.9V12c0-.9-.7-1.6-1.6-1.6s-1.6.7-1.6 1.6v-1.2c0-.9-.7-1.6-1.6-1.6S14.800 9.900 14.800 10.800V9.800c0-.9-.7-1.600-1.600-1.600-.4 0-.8.2-1.100.4V4c0-1-.8-1.800-1.800-1.800z"
              fill="#fff"
              stroke="#111"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
          </svg>
        )}
        {mode === "text" && (
          // I-beam; hotspot at its centre
          <svg width="12" height="24" viewBox="0 0 12 24" style={{ display: "block", filter: SHADOW, marginLeft: -6, marginTop: -12 }}>
            <path d="M3 2h6M6 2v20M3 22h6" stroke="#fff" strokeWidth="4" strokeLinecap="round" fill="none" />
            <path d="M3 2h6M6 2v20M3 22h6" stroke="#111" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          </svg>
        )}
      </div>
    </div>
  )
}
