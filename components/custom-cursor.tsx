"use client"

import { useEffect, useRef, useState } from "react"

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)
  const [clicking, setClicking] = useState(false)
  const [hovering, setHovering] = useState(false)
  const [text, setText] = useState(false)

  useEffect(() => {
    // Touch phones have no cursor: skip the animation loop and DOM observer entirely
    if (navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches) return

    // Use refs + direct DOM manipulation for max speed — no React re-renders
    let ringX = -100, ringY = -100
    let dotX = -100, dotY = -100
    let frame: number

    const moveDot = (x: number, y: number) => {
      dotX = x
      dotY = y
      if (dotRef.current) {
        dotRef.current.style.transform = `translate(${x}px, ${y}px)`
      }
    }

    const animateRing = () => {
      // Ring follows dot with smooth lerp — faster: 0.18 factor
      ringX += (dotX - ringX) * 0.18
      ringY += (dotY - ringY) * 0.18
      if (ringRef.current) {
        ringRef.current.style.transform = `translate(${ringX}px, ${ringY}px)`
      }
      frame = requestAnimationFrame(animateRing)
    }

    const onMove = (e: MouseEvent) => {
      moveDot(e.clientX, e.clientY)
      setVisible(true)
      // Hide the system arrow only once a real mouse has moved (never on touch)
      document.documentElement.classList.add("cc-on")
    }

    const onDown = () => setClicking(true)
    const onUp = () => setClicking(false)
    const onLeave = () => setVisible(false)
    const onEnter = () => setVisible(true)

    // Text fields get a thin I-beam style bar instead of the ring
    const onOver = (e: MouseEvent) => {
      const t = e.target as Element | null
      setText(!!t?.closest?.("input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]):not([type=submit]), textarea, [contenteditable='true']"))
    }
    const onHoverIn = () => setHovering(true)
    const onHoverOut = () => setHovering(false)

    window.addEventListener("mousemove", onMove, { passive: true })
    window.addEventListener("mousedown", onDown)
    window.addEventListener("mouseup", onUp)
    document.addEventListener("mouseleave", onLeave)
    document.addEventListener("mouseenter", onEnter)
    document.addEventListener("mouseover", onOver, { passive: true })

    // Add hover detection to interactive elements
    const addListeners = () => {
      document.querySelectorAll("a, button, [role='button'], input, textarea").forEach(el => {
        el.addEventListener("mouseenter", onHoverIn)
        el.addEventListener("mouseleave", onHoverOut)
      })
    }
    addListeners()

    // Re-add listeners when DOM changes
    const observer = new MutationObserver(addListeners)
    observer.observe(document.body, { childList: true, subtree: true })

    frame = requestAnimationFrame(animateRing)

    return () => {
      window.removeEventListener("mousemove", onMove)
      window.removeEventListener("mousedown", onDown)
      window.removeEventListener("mouseup", onUp)
      document.removeEventListener("mouseleave", onLeave)
      document.removeEventListener("mouseenter", onEnter)
      document.removeEventListener("mouseover", onOver)
      document.documentElement.classList.remove("cc-on")
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [])

  // Don't render on touch devices
  if (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) return null

  return (
    <>
      {/* Outer ring — slightly delayed */}
      <div
        ref={ringRef}
        className="pointer-events-none fixed left-0 top-0 z-[9998] rounded-full"
        style={{
          width: text ? 2 : hovering ? 44 : 32,
          height: text ? 24 : hovering ? 44 : 32,
          marginLeft: text ? -1 : hovering ? -22 : -16,
          marginTop: text ? -12 : hovering ? -22 : -16,
          borderRadius: text ? 2 : undefined,
          background: text ? "var(--site-accent)" : undefined,
          border: `1px solid color-mix(in srgb, var(--site-accent) ${hovering ? 60 : 30}%, transparent)`,
          ...(text ? {} : { background: hovering ? "color-mix(in srgb, var(--site-accent) 6%, transparent)" : "transparent" }),
          opacity: visible ? 1 : 0,
          transition: "width 0.15s, height 0.15s, margin 0.15s, border-color 0.15s, opacity 0.2s",
          willChange: "transform",
        }}
      />

      {/* Inner dot — instant */}
      <div
        ref={dotRef}
        className="pointer-events-none fixed left-0 top-0 z-[9999] rounded-full bg-site-accent"
        style={{
          width: clicking ? 6 : 7,
          height: clicking ? 6 : 7,
          marginLeft: clicking ? -3 : -3.5,
          marginTop: clicking ? -3 : -3.5,
          opacity: visible && !text ? 1 : 0,
          boxShadow: "0 0 6px color-mix(in srgb, var(--site-accent) 70%, transparent)",
          transition: "width 0.1s, height 0.1s, opacity 0.15s",
          willChange: "transform",
        }}
      />
    </>
  )
}