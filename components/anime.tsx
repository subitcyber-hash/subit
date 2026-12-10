"use client"

import { motion } from "framer-motion"
import { Tv } from "lucide-react"
import { favorites, watching, type Anime } from "@/lib/anime"

// "Currently watching" + favorite anime. The list lives in lib/anime.ts — edit that file, not this one.

function Poster({ a, className = "" }: { a: Anime; className?: string }) {
  return (
    <div className={`anime-poster relative overflow-hidden ${className}`}>
      {a.image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={a.image} alt="" loading="lazy" draggable={false} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110" style={{ objectPosition: a.pos ?? "50% 40%" }} />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-800 to-black" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
    </div>
  )
}

export function AnimeSection() {
  return (
    <section id="anime" className="relative py-20">
      <div className="mx-auto max-w-5xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6 }}
        >
          <span className="mb-3 block text-sm font-medium uppercase tracking-widest text-muted-foreground">Anime</span>
          <h2 className="mb-8 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">My anime</h2>
        </motion.div>

        {/* what I'm watching right now */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.6, delay: 0.05 }}
          className="group glass-light relative mb-6 overflow-hidden rounded-3xl"
        >
          <Poster a={watching} className="h-52 sm:h-60" />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
            <div>
              <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/50 px-3 py-1 text-[11px] uppercase tracking-widest text-white/80">
                <span className="anime-live" aria-hidden="true" />
                {watching.note}
              </span>
              <h3 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">{watching.title}</h3>
            </div>
            <Tv className="hidden shrink-0 text-white/60 sm:block" size={28} aria-hidden="true" />
          </div>
        </motion.div>

        {/* favorites */}
        <p className="mb-3 text-xs font-medium uppercase tracking-widest text-muted-foreground">Favorites</p>
        <div className="grid gap-4 sm:grid-cols-3">
          {favorites.map((a, i) => (
            <motion.div
              key={a.title}
              initial={{ opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.6, delay: i * 0.08 }}
              className="group glass-light relative overflow-hidden rounded-2xl transition-transform duration-300 hover:-translate-y-1"
            >
              <Poster a={a} className="h-44" />
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="font-semibold text-white">{a.title}</h3>
                <p className="text-sm text-white/65">{a.note}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
      <style>{`
        .anime-live{width:7px;height:7px;border-radius:50%;background:var(--site-accent);box-shadow:0 0 10px var(--site-accent);animation:anime-pulse 1.8s ease-in-out infinite}
        @keyframes anime-pulse{0%,100%{opacity:.4}50%{opacity:1}}
        @media (prefers-reduced-motion:reduce){.anime-live{animation:none}}
      `}</style>
    </section>
  )
}
