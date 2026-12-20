"use client"

import Link from "next/link"
import { motion } from "framer-motion"
import { ArrowUpRight, Code2, Gamepad2, Globe, Palette, Utensils, Video, Github } from "lucide-react"
import type { LucideIcon } from "lucide-react"

type Project = {
  title: string
  description: string
  icon: LucideIcon
  tags: string[]
  href?: string
  linkLabel?: string
  wide?: boolean
}

// ✏️ Edit this list to change what shows up in the section.
// Remove `href` from a project if it has no link yet.
const PROJECTS: Project[] = [
  {
    title: "VEXORA",
    description:
      "A gaming news and resource site: news, guides, honest reviews, downloads and gear picks, all from the player's perspective.",
    icon: Gamepad2,
    tags: ["Gaming", "News", "Guides", "Reviews"],
    href: "https://vexora.subit.site/",
    linkLabel: "Visit site",
    wide: true,
  },
  {
    title: "NOIRÉ",
    description:
      "Website for a premium contemporary restaurant: an elegant dark design built around the food, the ingredients and the evening.",
    icon: Utensils,
    tags: ["Restaurant", "Web Design", "Landing Page"],
    href: "https://noire-mbw8.netlify.app/",
    linkLabel: "Visit site",
  },
  {
    title: "subit.site",
    description:
      "This personal portfolio, designed and built from scratch with Next.js, Tailwind and Framer Motion.",
    icon: Code2,
    tags: ["Next.js", "Tailwind", "Framer Motion"],
    href: "https://github.com/subitcyber-hash/subit",
    linkLabel: "View code",
  },
  {
    title: "Web Design",
    description:
      "Clean, modern and animated websites and landing pages, designed and coded from scratch.",
    icon: Globe,
    tags: ["UI Design", "Responsive", "Animations"],
  },
  {
    title: "Edits & Motion",
    description:
      "Short-form video edits and motion graphics made with CapCut and Alight Motion.",
    icon: Video,
    tags: ["CapCut", "Alight Motion", "Video"],
  },
  {
    title: "Art & Graphics",
    description:
      "Anime and aesthetic artwork, posters and graphics designed in Canva.",
    icon: Palette,
    tags: ["Anime", "Aesthetic", "Canva"],
  },
]

const featClass = "vx-card group"

const cardClass =
  "glass-light group relative flex h-full flex-col gap-5 rounded-2xl p-6 transition-colors hover:bg-foreground/5"

export function Projects() {
  return (
    <section id="projects" className="relative py-24">
      <div className="mx-auto max-w-7xl px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mb-12"
        >
          <span className="mb-2 block text-sm font-medium uppercase tracking-widest text-muted-foreground">
            Featured
          </span>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Projects
          </h2>
        </motion.div>

        <div className="grid gap-5 sm:grid-cols-2">
          {PROJECTS.map((project, i) => {
            const Icon = project.icon
            const feat = !!project.wide
            const card = feat ? (
              <>
                <div className="vx-shot" aria-hidden="true" />
                <div className="vx-inner">
                  <div className="vx-body">
                    <h3 className="vx-title">
                      <Icon className="vx-icon" style={{ color: "#c6f432" }} />
                      {project.title}
                    </h3>
                    <p className="vx-desc">{project.description}</p>
                    <div className="vx-tags">
                      {project.tags.map((tag) => (
                        <span key={tag} className="vx-tag">{tag}</span>
                      ))}
                    </div>
                  </div>
                  <span className="vx-cta">
                    {project.linkLabel}
                    <ArrowUpRight size={18} className="vx-arrow" />
                  </span>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div className="rounded-xl bg-foreground/5 p-3 transition-colors group-hover:bg-foreground/10">
                    <Icon size={22} className="text-site-accent" />
                  </div>
                  {project.href && (
                    <ArrowUpRight
                      size={20}
                      className="text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-site-accent"
                    />
                  )}
                </div>

                <div>
                  <h3 className="mb-2 text-xl font-semibold text-foreground">
                    {project.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {project.description}
                  </p>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-foreground/5 px-3 py-1 text-xs text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                  {project.linkLabel && (
                    <span className="ml-auto flex items-center gap-1 text-xs font-medium text-foreground/70 group-hover:text-site-accent">
                      {project.linkLabel === "View code" && <Github size={12} />}
                      {project.linkLabel}
                    </span>
                  )}
                </div>
              </>
            )

            return (
              <motion.div
                key={project.title}
                className={project.wide || (i === PROJECTS.length - 1 && PROJECTS.filter((x) => !x.wide).length % 2 === 1) ? "sm:col-span-2" : undefined}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.08 }}
                whileHover={{ y: -4 }}
                style={{ perspective: 900 }}
              >
                {project.href ? (
                  <a
                    href={project.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={feat ? featClass : cardClass}
                    {...(feat ? {} : { "data-tilt": true })}
                  >
                    {card}
                  </a>
                ) : (
                  <div className={cardClass} data-tilt>{card}</div>
                )}
              </motion.div>
            )
          })}
        </div>
        <div className="mt-10 flex justify-center">
          <Link
            href="/portfolio"
            className="inline-flex items-center gap-2 rounded-full border border-foreground/20 px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-site-accent hover:text-site-accent"
          >
            View full portfolio <ArrowUpRight size={16} />
          </Link>
        </div>
      </div>
    </section>
  )
}
