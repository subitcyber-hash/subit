// Day / Night mood. Night is the default and needs no attribute; Day sets html[data-mood="day"].
export type Mood = "night" | "day"
export const MOOD_KEY = "subit-mood"

// Runs in <head> before first paint so a saved Day choice never flashes dark.
export const MOOD_INIT_SCRIPT = `try{if(localStorage.getItem(${JSON.stringify(MOOD_KEY)})==="day")document.documentElement.setAttribute("data-mood","day")}catch(e){}`

export function readMood(): Mood {
  try {
    return document.documentElement.getAttribute("data-mood") === "day" ? "day" : "night"
  } catch {
    return "night"
  }
}

export function applyMood(m: Mood) {
  const root = document.documentElement
  if (m === "day") root.setAttribute("data-mood", "day")
  else root.removeAttribute("data-mood")
  try {
    if (m === "day") localStorage.setItem(MOOD_KEY, "day")
    else localStorage.removeItem(MOOD_KEY)
  } catch {
    /* storage blocked: the choice still applies for this visit */
  }
  window.dispatchEvent(new CustomEvent("subit:mood-change", { detail: m }))
}
