export type Project = {
  title: string
  kind: string
  description: string
  meta: string[]
  href: string
  cta: string
  url: string
  image?: string
  ar?: number
  alt?: string
}

export const PROJECTS: Project[] = [
  {
    title: "VEXORA",
    kind: "Gaming news website",
    description: "News, guides, honest reviews, downloads and gear picks, all written from the player's side of the screen.",
    meta: ["Design", "Development", "Content site"],
    href: "https://vexora.subit.site/",
    cta: "Visit vexora.subit.site",
    url: "vexora.subit.site",
    image: "/vexora-site.webp",
    ar: (1600 / 767) * 1.12,
    alt: "Screenshot of the VEXORA gaming news website",
  },
  {
    title: "NOIRÉ",
    kind: "Restaurant website",
    description: "A contemporary restaurant site built around the food, the ingredients and the evening: dark, elegant and easy to book from a phone.",
    meta: ["Design", "Development", "Landing page"],
    href: "https://noire.subit.site/",
    cta: "Visit noire.subit.site",
    url: "noire.subit.site",
    image: "/noire-preview.webp",
    ar: (1600 / 1067) * 1.12,
    alt: "Screenshot of the NOIRÉ restaurant website",
  },
  {
    title: "subit.site",
    kind: "This portfolio",
    description: "Designed and coded from scratch. Smooth scrolling comes from Lenis, the motion from GSAP, and every page is deployed on Vercel.",
    meta: ["Next.js", "Tailwind", "GSAP", "Lenis"],
    href: "https://github.com/subitcyber-hash/subit",
    cta: "Read the code on GitHub",
    url: "subit.site",
  },
]
