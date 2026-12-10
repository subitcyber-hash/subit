"use client"

import { useEffect, useState } from "react"
import { Moon, Sun } from "lucide-react"
import { applyMood, readMood, type Mood } from "@/lib/mood"

export function MoodToggle({ className = "" }: { className?: string }) {
  const [mood, setMood] = useState<Mood>("night")

  useEffect(() => {
    setMood(readMood())
    const on = (e: Event) => setMood((e as CustomEvent<Mood>).detail)
    window.addEventListener("subit:mood-change", on)
    return () => window.removeEventListener("subit:mood-change", on)
  }, [])

  const toggle = () => {
    const next: Mood = mood === "day" ? "night" : "day"
    const root = document.documentElement
    root.setAttribute("data-mood-anim", "")
    applyMood(next)
    setMood(next)
    window.setTimeout(() => root.removeAttribute("data-mood-anim"), 500)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mood === "day" ? "Switch to night mode" : "Switch to day mode"}
      title={mood === "day" ? "Night mode" : "Day mode"}
      className={`flex h-8 w-8 items-center justify-center rounded-full text-foreground transition-colors hover:text-site-accent ${className}`}
    >
      {mood === "day" ? <Moon size={16} /> : <Sun size={16} />}
    </button>
  )
}
