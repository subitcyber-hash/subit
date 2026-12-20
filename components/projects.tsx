"use client"

import { motion } from "framer-motion"
import { ArrowUpRight, Briefcase, Globe, Palette, Video } from "lucide-react"
import type { LucideIcon } from "lucide-react"

type Project = {
  title: string
  description: string
  icon: LucideIcon
  tags: string[]
  href?: string
  linkLabel?: string
}

// ✏️ Edit this list to change what shows up in the section.
// Remove `href` from a project if it has no link yet.
const PROJECTS: Project[] = [
  {
    title: "Portfolio",
    description:
      "Websites I designed and built, like VEXORA and NOIRÉ. Open the full portfolio to see all my work.",
    icon: Briefcase,
    tags: ["Websites", "VEXORA", "NOIRÉ"],
    href: "/portfolio",
    linkLabel: "View portfolio",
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
            const card = (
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
                                            {project.linkLabel}
                    </span>
                  )}
                </div>
              </>
            )

            return (
              <motion.div
                key={project.title}
                className={i === PROJECTS.length - 1 && PROJECTS.length % 2 === 1 ? "sm:col-span-2" : undefined}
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
                    {...(project.href.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" })}
                    className={cardClass}
                    data-tilt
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
      </div>
    </section>
  )
}
