// Simulated website terminal: a fixed set of commands that return plain data.
// Nothing here executes user input — free text gets an automatic keyword-based reply.
// All links/handles/facts below mirror what already exists on the site (projects.tsx, socials.tsx,
// hero.tsx, footer.tsx, contact.tsx, about.tsx).

import { faqAnswer } from "./brain"
import { ageYears } from "./age"
import { ACCENTS, type AccentId } from "./accent"

export type Line =
  | { kind: "text"; text: string; tone?: "dim" | "accent" | "error" }
  | { kind: "row"; key: string; value: string; href?: string }
  | { kind: "blank" }

export type CommandResult = { lines: Line[] } | { clear: true }

const text = (t: string, tone?: "dim" | "accent" | "error"): Line => ({ kind: "text", text: t, tone })
const row = (key: string, value: string, href?: string): Line => ({ kind: "row", key, value, href })
const blank: Line = { kind: "blank" }

type Group = "info" | "fun" | "system"
export const COMMANDS: readonly { name: string; desc: string; group: Group; quick?: boolean }[] = [
  { name: "help", desc: "list all available commands", group: "system", quick: true },
  { name: "about", desc: "a short intro to Subit", group: "info", quick: true },
  { name: "projects", desc: "things I've built and made", group: "info", quick: true },
  { name: "interests", desc: "anime, music, games, tech & more", group: "info" },
  { name: "skills", desc: "what I'm learning and using", group: "info", quick: true },
  { name: "socials", desc: "find me around the internet", group: "info", quick: true },
  { name: "contact", desc: "get in touch", group: "info", quick: true },
  { name: "whoami", desc: "who are you, exactly?", group: "info" },
  { name: "neofetch", desc: "system info for this site", group: "info", quick: true },
  { name: "github", desc: "the source code of this site", group: "info" },
  { name: "nowplaying", desc: "what I'm listening to right now", group: "info" },
  { name: "ls", desc: "list the files in this little world", group: "info" },
  { name: "cat", desc: "read a file, e.g. cat about.txt", group: "info" },
  { name: "tree", desc: "the whole site as a tree", group: "info" },
  { name: "pwd", desc: "where am I?", group: "info" },
  { name: "joke", desc: "a (programmer) joke", group: "fun", quick: true },
  { name: "fortune", desc: "a tiny piece of wisdom", group: "fun" },
  { name: "guess", desc: "play a number-guessing game", group: "fun", quick: true },
  { name: "flip", desc: "flip a coin", group: "fun" },
  { name: "roll", desc: "roll a die, e.g. roll 20", group: "fun" },
  { name: "8ball", desc: "ask the magic 8-ball a question", group: "fun" },
  { name: "cowsay", desc: "make a cow say something", group: "fun" },
  { name: "ascii", desc: "big SUBIT banner", group: "fun" },
  { name: "ping", desc: "ping something (simulated)", group: "fun" },
  { name: "echo", desc: "repeat what you type", group: "fun" },
  { name: "theme", desc: "change the accent color, e.g. theme violet", group: "system", quick: true },
  { name: "goto", desc: "jump to a section, e.g. goto projects", group: "system" },
  { name: "sound", desc: "sound effects on / off", group: "system" },
  { name: "date", desc: "show the current date and time", group: "system" },
  { name: "history", desc: "commands you've run", group: "system" },
  { name: "clear", desc: "clear the terminal", group: "system", quick: true },
]

export const COMMAND_NAMES: string[] = COMMANDS.map((c) => c.name)

export const MAX_INPUT = 120

// Things people try in a real shell. We stay a pretend terminal and say so.
const SHELL_ISH = new Set([
  "sudo", "cd", "curl", "wget", "ssh", "mkdir", "touch", "chmod", "kill",
  "bash", "sh", "node", "python", "npm", "nmap", "mv", "cp",
])

export function sanitizeInput(raw: string): string {
  // Collapse whitespace and strip control / invisible characters; length-capped.
  return raw
    .replace(/[\u0000-\u001F\u007F​-‏‪-‮⁠-⁯﻿]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_INPUT)
}

// Hidden commands (not listed in help). They only return text; the UI may also trigger a visual effect.
export type SecretEffect = "matrix" | "hire"
export function secretEffect(input: string): SecretEffect | null {
  const c = sanitizeInput(input).toLowerCase()
  if (c === "matrix") return "matrix"
  if (/^sudo\s+hire[\s-]?me$/.test(c)) return "hire"
  return null
}

// ── UI effects: commands that change something on the page. Parsed here (pure), carried out by the terminal component.
export type UiEffect =
  | { type: "accent"; id: AccentId }
  | { type: "goto"; id: string }
  | { type: "sfx"; on: boolean }
  | { type: "history" }
  | { type: "nowplaying" }

const SECTIONS = ["home", "about", "projects", "socials", "contact"] as const
const accentFrom = (arg: string): AccentId | null => {
  const a = arg.toLowerCase()
  if (a === "default" || a === "reset") return "ice"
  const hit = ACCENTS.find((x) => x.id === a || x.name.toLowerCase() === a || x.name.toLowerCase().replace(" ", "") === a)
  return hit ? hit.id : null
}

export function commandEffect(input: string): UiEffect | null {
  const [cmd, ...rest] = sanitizeInput(input).toLowerCase().split(" ")
  const arg = rest.join(" ")
  if (cmd === "theme" || cmd === "accent" || cmd === "color") {
    const id = accentFrom(arg)
    return id ? { type: "accent", id } : null
  }
  if (cmd === "goto" || cmd === "open") {
    const id = SECTIONS.find((x) => x === arg.replace(/^#/, ""))
    return id ? { type: "goto", id } : null
  }
  if (cmd === "sound" || cmd === "sfx") return arg === "on" || arg === "off" ? { type: "sfx", on: arg === "on" } : null
  if (cmd === "history") return { type: "history" }
  if (cmd === "nowplaying" || cmd === "music" || cmd === "song") return { type: "nowplaying" }
  return null
}

const EXTRA_NAMES = new Set(["quote", "banner", "accent", "color", "open", "sfx", "music", "song", "rm", "vim", "vi", "nano", "emacs", "git", "exit", "logout", "quit", "uptime", "hello", "hi"])
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)]
const JOKES: [string, string][] = [
  ["Why do programmers prefer dark mode?", "Because light attracts bugs. 🐛"],
  ["Why did the developer go broke?", "He used up all his cache. 💸"],
  ["How many programmers does it take to change a light bulb?", "None — that's a hardware problem."],
  ["A SQL query walks into a bar, sees two tables…", "…and asks, 'Can I join you?'"],
  ["Why was the JavaScript developer sad?", "Because he didn't Node how to Express himself."],
  ["What's a programmer's favourite place to hang out?", "The Foo Bar."],
  ["Why do Java developers wear glasses?", "Because they can't C#. 👓"],
  ["There are 10 types of people in the world.", "Those who understand binary, and those who don't."],
  ["It works on my machine.", "Then we'll ship your machine. 📦"],
  ["Why did the meme go to therapy?", "Too many unresolved references. 😭"],
]
const FORTUNES = [
  "Ship it before it's perfect — you'll fix it faster in public.",
  "The bug you can't find is usually in the line you were sure about.",
  "Small progress every day beats a big plan someday.",
  "You don't have to see the whole staircase, just take the first step.",
  "Good vibes compile faster.",
  "Copy less, understand more, then build your own.",
  "Rest is part of the work.",
  "Today's confusing thing is tomorrow's easy thing.",
  "Be the person your younger self needed to see online.",
  "Make it work, make it right, make it fast — in that order.",
]
const EIGHT = [
  "It is certain.", "Without a doubt.", "Yes, definitely.", "Most likely.", "Signs point to yes.",
  "Reply hazy, try again.", "Ask again later.", "Cannot predict now.",
  "Don't count on it.", "My sources say no.", "Very doubtful.", "Outlook not so good.",
]

const FILES: Record<string, string> = {
  "about.txt": "about",
  "projects.txt": "projects",
  "skills.txt": "skills",
  "interests.txt": "interests",
  "socials.txt": "socials",
  "contact.txt": "contact",
}

const SITE_TREE = [
  "subit.site/",
  "├── home/        hero + intro",
  "├── about/       who I am",
  "├── projects/    things I've made",
  "├── socials/     find me online",
  "├── terminal/    you are here 📍",
  "├── contact/     say hi",
  "└── links/       link-in-bio page",
]

function cowsay(msg: string): Line[] {
  const words = msg.split(" ")
  const rows: string[] = []
  let cur = ""
  for (const w of words) {
    if ((cur + " " + w).trim().length > 28) {
      rows.push(cur.trim())
      cur = w
    } else cur = (cur + " " + w).trim()
  }
  if (cur) rows.push(cur)
  const width = Math.max(...rows.map((r) => r.length))
  const art = [
    " " + "_".repeat(width + 2),
    ...rows.map((r) => `< ${r.padEnd(width)} >`),
    " " + "-".repeat(width + 2),
    "        \\   ^__^",
    "         \\  (oo)\\_______",
    "            (__)\\       )\\/\\",
    "                ||----w |",
    "                ||     ||",
  ]
  return art.map((l) => text(l))
}

const BANNER = [
  " ____  _   _ ____ ___ _____ ",
  "/ ___|| | | | __ )_ _|_   _|",
  "\\___ \\| | | |  _ \\| |  | |  ",
  " ___) | |_| | |_) | |  | |  ",
  "|____/ \\___/|____/___| |_|  ",
]

function extraCommand(name: string, rest: string[], now: Date): Line[] | null {
  const arg = rest.join(" ")
  switch (name) {
    case "neofetch":
      return [
        text("   ▄▄▄▄▄▄▄▄     visitor@subit.site", "accent"),
        text("  ██▀▀▀▀▀▀▀     ──────────────────"),
        text("  ▀██▄▄▄▄▄▄     OS: subit.site"),
        text("    ▀▀▀▀▀██▄    Host: Vercel"),
        text("  ▄▄▄▄▄▄▄██▀    Framework: Next.js 16"),
        text("  ▀▀▀▀▀▀▀▀      UI: React 19 · Tailwind v4"),
        text("                Motion: Framer Motion"),
        text(`                Owner: Subit (${ageYears()})`),
        text("                Shell: pretend-sh 1.0"),
        text("                Terminal: you're in it", "dim"),
      ]
    case "github":
      return [text("This site is open source:", "accent"), row("repo", "subitcyber-hash/subit", "https://github.com/subitcyber-hash/subit")]
    case "pwd":
      return [text("/home/visitor/subit.site")]
    case "ls":
      return [
        text(Object.keys(FILES).join("   "), "accent"),
        text("secrets/   links/   terminal/", "dim"),
        text("(try 'cat about.txt' — or hunt for what's inside secrets/ 👀)", "dim"),
      ]
    case "tree":
      return SITE_TREE.map((l, i) => text(l, i === 0 ? "accent" : undefined))
    case "cat": {
      if (!arg) return [text("cat: missing file — try 'ls' to see what's here.", "error")]
      const f = arg.toLowerCase()
      if (FILES[f]) {
        const r = runCommand(FILES[f], now)
        return "lines" in r ? r.lines : []
      }
      if (f === "readme.md") return [text("# subit.site", "accent"), text("A small corner of the internet. Say hi — type 'help'.")]
      if (f.startsWith("secrets")) return [text("cat: secrets: Is a directory. (Some things you have to find, not read 😏)", "error")]
      return [text(`cat: ${arg}: No such file or directory`, "error"), text("Type 'ls' to see the files.", "dim")]
    }
    case "echo": {
      const map: Record<string, string> = { $HOME: "/home/visitor", $USER: "visitor", $SHELL: "pretend-sh", $PATH: "/usr/local/vibes:/usr/bin/memes", $0: "pretend-sh" }
      return [text(map[arg] ?? arg ?? "")]
    }
    case "joke": {
      const [q, a] = pick(JOKES)
      return [text(q, "accent"), text(a)]
    }
    case "fortune":
    case "quote":
      return [text("🔮 " + pick(FORTUNES), "accent")]
    case "flip":
      return [text(Math.random() < 0.5 ? "🪙 Heads" : "🪙 Tails", "accent")]
    case "roll": {
      const n = Math.max(2, Math.min(1000, Math.floor(Number(rest[0]) || 6)))
      return [text(`🎲 d${n} → ${1 + Math.floor(Math.random() * n)}`, "accent")]
    }
    case "8ball":
      return arg ? [text(`🎱 ${pick(EIGHT)}`, "accent")] : [text("Ask a question first, e.g.  8ball will I ship today?", "error")]
    case "cowsay":
      return cowsay(arg || "moo — type something after cowsay")
    case "ascii":
    case "banner":
      return [...BANNER.map((l) => text(l, "accent")), text("subit.site", "dim")]
    case "ping": {
      const host = (arg || "subit.site").slice(0, 40)
      const ms = () => (8 + Math.random() * 20).toFixed(1)
      return [
        text(`PING ${host} — simulated, nothing is really sent`, "dim"),
        ...[1, 2, 3, 4].map((n) => text(`64 bytes from ${host}: icmp_seq=${n} ttl=57 time=${ms()} ms`)),
        text("4 packets transmitted, 4 received, 0% packet loss", "accent"),
      ]
    }
    case "theme":
    case "accent":
    case "color": {
      if (!arg) {
        return [
          text("Accent colors:", "accent"),
          ...ACCENTS.map((a) => row(a.id, `${a.name}  ${a.hex}`)),
          blank,
          text("Use:  theme violet   (or  theme default)", "dim"),
        ]
      }
      const id = accentFrom(arg)
      if (!id) return [text(`theme: unknown color '${arg}'. Options: ${ACCENTS.map((a) => a.id).join(", ")}`, "error")]
      return [text(`✔ Accent color → ${ACCENTS.find((a) => a.id === id)!.name}`, "accent")]
    }
    case "goto":
    case "open": {
      const id = SECTIONS.find((x) => x === arg.replace(/^#/, ""))
      if (!id) return [text(`goto: where? Options: ${SECTIONS.join(", ")}`, "error")]
      return [text(`Scrolling to ${id}…`, "accent")]
    }
    case "sound":
    case "sfx":
      if (arg !== "on" && arg !== "off") return [text("Usage:  sound on   |   sound off", "error")]
      return [text(`🔊 Sound effects ${arg}`, "accent")]
    case "history":
      return [] // filled in by the terminal (it owns the history)
    case "nowplaying":
    case "music":
    case "song":
      return [text("Checking what's playing…", "dim")] // replaced by the terminal once Last.fm answers
    // ── pretend-shell jokes
    case "rm":
      return [text("rm: permission denied — nice try though 😏", "error"), text("Nothing here can be deleted. This is a pretend terminal.", "dim")]
    case "vim":
    case "nano":
    case "vi":
    case "emacs":
      return [text(`${name}: nothing to edit here. (And yes, you'd never have found the exit anyway.)`, "dim")]
    case "git":
      return arg.startsWith("log")
        ? [text("commit a1b2c3d (HEAD -> main)", "accent"), text("    still building this site, one commit at a time"), row("real repo", "github.com/subitcyber-hash/subit", "https://github.com/subitcyber-hash/subit")]
        : [text("On branch main", "accent"), text("nothing to commit, working tree clean ✨")]
    case "exit":
    case "logout":
    case "quit":
      return [text("There's no escape from subit.site 😈", "accent"), text("(just close the tab if you must)", "dim")]
    case "uptime":
      return [text(`up since you opened this tab · ${now.toLocaleTimeString()}`)]
    case "hello":
    case "hi":
      return [text("Hey! 👋 Type 'help' to see what I can do.", "accent")]
    default:
      return null
  }
}

export function runCommand(input: string, now: Date = new Date()): CommandResult {
  const clean = sanitizeInput(input)
  const name = clean.split(" ")[0].toLowerCase()

  const secret = secretEffect(clean)
  if (secret === "matrix") {
    return { lines: [text("Wake up, visitor...", "accent"), text("The Matrix has you. (press Esc or tap to exit)", "dim")] }
  }
  if (secret === "hire") {
    return {
      lines: [
        text("[sudo] password for visitor: ********", "dim"),
        text("Access granted. Great choice. 🎉", "accent"),
        text("Taking you to the contact form…"),
      ],
    }
  }

  switch (name) {
    case "help": {
      const groups: [Group, string][] = [["info", "About me"], ["fun", "Fun"], ["system", "Site & terminal"]]
      return {
        lines: [
          ...groups.flatMap(([g, title]) => [text(`${title}:`, "accent"), ...COMMANDS.filter((c) => c.group === g).map((c) => row(c.name, c.desc)), blank]),
          text("Tip: ↑ / ↓ for history, Tab to autocomplete, or just type anything to chat.", "dim"),
        ],
      }
    }

    case "about":
      return {
        lines: [
          text("Hey, I'm Subit.", "accent"),
          text("Just a guy trying to figure life out, build cool things, and become someone I'm proud of."),
          text("I'm into technology, web design, and exploring what the internet has to offer."),
          blank,
          row("age", String(ageYears())),
          row("born", "2008"),
          row("class", "HSC"),
          blank,
          text("Just me, my little world, and a lot left to figure out.", "dim"),
        ],
      }

    case "projects":
      return {
        lines: [
          text("Projects:", "accent"),
          row("subit.site", "this portfolio — Next.js, Tailwind, Framer Motion", "https://github.com/subitcyber-hash/subit"),
          row("web design", "clean, modern, animated websites and landing pages"),
          row("edits & motion", "short-form edits in CapCut and Alight Motion"),
          row("art & graphics", "anime and aesthetic artwork, posters in Canva"),
          blank,
          text("More in the Projects section above.", "dim"),
        ],
      }

    case "interests":
      return {
        lines: [
          text("Interests:", "accent"),
          row("anime", "watching it in my free time"),
          row("music", "usually listening to something"),
          row("gaming", "COD · Minecraft · Elden Ring"),
          row("technology", "web design, the internet, building things"),
          row("football", "Argentina · Barcelona"),
        ],
      }

    case "skills":
      return {
        lines: [
          text("Learning:", "accent"),
          row("web dev", "Next.js · Tailwind · Framer Motion"),
          row("cybersecurity", "currently learning"),
          blank,
          text("Tools I use:", "accent"),
          row("editing", "CapCut · Alight Motion"),
          row("design", "Canva"),
          row("code", "VS Code · Next.js"),
        ],
      }

    case "socials":
      return {
        lines: [
          text("Find me here:", "accent"),
          row("instagram", "@subynxz (main)", "https://instagram.com/subynxz"),
          row("instagram", "@zexqvi (2nd)", "https://instagram.com/zexqvi"),
          row("tiktok", "@subynx", "https://www.tiktok.com/@subynx"),
          row("facebook", "Subit Ash", "https://www.facebook.com/w0xx6"),
          row("twitter / x", "@Fuegoweb3", "https://x.com/Fuegoweb3"),
          row("pinterest", "@subitfuego", "https://pin.it/3WDLn1zBO"),
          row("telegram", "@SubitFuego", "https://t.me/SubitFuego"),
          row("discord", "cooked together", "https://discord.gg/DvyaHtx7E"),
          row("whatsapp", "message me", "https://wa.me/8801732875763"),
        ],
      }

    case "contact":
      return {
        lines: [
          text("Get in touch:", "accent"),
          row("email", "subitfuego@subit.site", "mailto:subitfuego@subit.site"),
          row("form", "use the contact form on this page", "#contact"),
        ],
      }

    case "date":
      return {
        lines: [
          text(
            now.toLocaleString(undefined, {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
              timeZoneName: "short",
            }),
          ),
        ],
      }

    case "whoami": {
      let tz = ""
      try {
        tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""
      } catch {
        /* ignore */
      }
      return {
        lines: [
          text("visitor", "accent"),
          text("A curious human exploring Subit's little corner of the internet."),
          ...(tz ? [row("timezone", tz)] : []),
          row("access", "read-only, no shell. you're safe here"),
        ],
      }
    }

    case "clear":
      return { clear: true }

    default: {
      const extra = extraCommand(name, clean.split(" ").slice(1), now)
      if (extra) return { lines: extra }
      if (SHELL_ISH.has(name)) {
        return {
          lines: [
            text(`${name}: this is a pretend terminal — nothing here runs real commands.`, "error"),
            text("Type 'help' to see what I do understand.", "dim"),
          ],
        }
      }
      return { lines: chatReply(clean) }
    }
  }
}

// Free-text auto replies: simple keyword intents built from facts already on the site.
// Nothing is evaluated or sent anywhere — input is only matched against fixed patterns.
const run = (cmd: string): Line[] => {
  const r = runCommand(cmd)
  return "lines" in r ? r.lines : []
}

const INTENTS: { test: RegExp; reply: (m: string) => Line[] }[] = [
  { test: /^(hi+|hello+|hey+|yo+|sup+|wass+up+|wassup|what'?s ?up|wsp|hola|salam|assalamu|what'?s up|wassup|good (morning|evening|afternoon|night))\b/, reply: () => [text("Hey! 👋 Welcome to my corner of the internet.", "accent"), text("Ask me anything — who I am, what I build, or how to reach me. Or type 'help'.")] },
  { test: /how are you|how r u|how('?s| is) it going|hru/, reply: () => [text("Doing great, thanks for asking! How about you?", "accent"), text("Type 'about' if you want to know more about me.", "dim")] },
  { test: /\b(who|what) (are|r) (you|u)\b|your name|who is subit|who made|about (you|subit|me)|introduce/, reply: () => run("about") },
  { test: /project|portfolio|built|build|made|website|work\b/, reply: () => run("projects") },
  { test: /skill|learn|tech|stack|code|coding|develop|program|cyber|hack|design|edit/, reply: () => run("skills") },
  { test: /interest|hobb|anime|music|song|game|gaming|football|soccer|messi|barca|fun\b|like to do/, reply: () => run("interests") },
  { test: /social|insta|tiktok|facebook|twitter|\bx\b|pinterest|telegram|discord|whatsapp|follow|find you/, reply: () => run("socials") },
  { test: /contact|email|mail|reach|hire|message|dm\b|talk to you|collab|business/, reply: () => run("contact") },
  { test: /age|old are|born|birthday|class|study|student|school|hsc/, reply: () => [text(`I'm ${ageYears()} (born in 2008) and currently in HSC.`, "accent"), text("Type 'about' for the short version of my story.", "dim")] },
  { test: /where|location|country|live|from\b|bangladesh/, reply: () => [text("I'm based in Bangladesh (UTC+6). 🌏", "accent"), text("The best way to reach me is the contact form or my socials.", "dim")] },
  { test: /time|date|today|day is/, reply: () => run("date") },
  { test: /thank|thx|ty\b|appreciate/, reply: () => [text("Anytime! 😊", "accent")] },
  { test: /\b(bye|goodbye|see you|cya|gn)\b/, reply: () => [text("See you around! Thanks for stopping by. 👋", "accent")] },
  { test: /love|cool|nice|awesome|great|amazing|good site|well done/, reply: () => [text("Thank you, that means a lot! 💙", "accent"), text("Feel free to follow me — type 'socials'.", "dim")] },
  { test: /joke|funny|meme/, reply: () => [text("Why do programmers prefer dark mode?", "accent"), text("Because light attracts bugs. 🐛"), text("More memes on my Instagram — type 'socials'.", "dim")] },
  { test: /help|command|what can (you|u) do|options/, reply: () => run("help") },
]

// True when the input isn't a command, a hidden command or a shell-style command, i.e. it's chat.
export function isFreeText(input: string): boolean {
  const clean = sanitizeInput(input)
  const name = clean.split(" ")[0].toLowerCase()
  if (!clean || COMMAND_NAMES.includes(name) || EXTRA_NAMES.has(name) || SHELL_ISH.has(name) || secretEffect(clean)) return false
  return true
}

export function chatReply(clean: string): Line[] {
  const m = clean.toLowerCase()
  const faq = faqAnswer(m)
  if (faq) return [text(faq, "accent")]
  for (const i of INTENTS) if (i.test.test(m)) return i.reply(m)
  return [
    text("Hmm, I'm not sure about that one yet. 🤔", "accent"),
    text("Try asking about my projects, skills, interests or how to contact me — or type 'help' for commands."),
  ]
}

export function linesToPlainText(lines: Line[]): string {
  return lines
    .map((l) => {
      if (l.kind === "blank") return ""
      if (l.kind === "row") return `${l.key.padEnd(16)}${l.value}${l.href && !l.value.includes(l.href) ? ` → ${l.href}` : ""}`
      return l.text
    })
    .join("\n")
}

export function completeCommand(prefix: string): string | null {
  const p = prefix.trim().toLowerCase()
  if (!p || p.includes(" ")) return null
  const matches = COMMAND_NAMES.filter((n) => n.startsWith(p))
  return matches.length === 1 ? matches[0] : null
}
