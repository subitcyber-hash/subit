import type { Line } from "./terminal"

// "guess": a tiny number-guessing game played inside the terminal.
export type GameState = { target: number; tries: number; max: number }
export const MAX_TRIES = 7

const t = (text: string, tone?: "dim" | "accent" | "error"): Line => ({ kind: "text", text, tone })

export function isGameStart(input: string): boolean {
  return input.trim().toLowerCase() === "guess"
}

export function startGame(rand: () => number = Math.random): { state: GameState; lines: Line[] } {
  return {
    state: { target: 1 + Math.floor(rand() * 100), tries: 0, max: MAX_TRIES },
    lines: [
      t("🎮 Guess the number!", "accent"),
      t(`I'm thinking of a number from 1 to 100. You have ${MAX_TRIES} tries.`),
      t("Type a number and press Enter. Type 'quit' to give up.", "dim"),
    ],
  }
}

// Returns the next state (null when the game is over) and the lines to print.
export function playTurn(state: GameState, input: string): { state: GameState | null; lines: Line[] } {
  const raw = input.trim().toLowerCase()
  if (raw === "quit" || raw === "exit" || raw === "q") {
    return { state: null, lines: [t(`Game over. It was ${state.target}. 👋`, "dim")] }
  }
  if (!/^\d{1,3}$/.test(raw)) {
    return { state, lines: [t("Type a whole number from 1 to 100 (or 'quit').", "error")] }
  }
  const n = Number(raw)
  if (n < 1 || n > 100) return { state, lines: [t("Between 1 and 100, please.", "error")] }

  const tries = state.tries + 1
  if (n === state.target) {
    return { state: null, lines: [t(`🎉 Correct! ${n} in ${tries} ${tries === 1 ? "try" : "tries"}.`, "accent"), t("Type 'guess' to play again.", "dim")] }
  }
  if (tries >= state.max) {
    return { state: null, lines: [t(`Out of tries. It was ${state.target}. 💀`, "error"), t("Type 'guess' to play again.", "dim")] }
  }
  const left = state.max - tries
  const hint = n < state.target ? "Higher ⬆" : "Lower ⬇"
  return { state: { ...state, tries }, lines: [t(`${hint}  (${left} ${left === 1 ? "try" : "tries"} left)`)] }
}
