import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, ArrowUpRight, Code2, Gamepad2, Mail, Utensils } from "lucide-react"
import type { LucideIcon } from "lucide-react"

export const metadata: Metadata = {
  title: "Portfolio",
  description: "Websites and projects designed and built by SUBIT: VEXORA, NOIRÉ and more.",
  alternates: { canonical: "/portfolio" },
  openGraph: { title: "SUBIT — Portfolio", description: "Websites and projects designed and built by SUBIT.", url: "https://subit.site/portfolio", type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "SUBIT — Portfolio", description: "Websites and projects designed and built by SUBIT.", images: ["/og.jpg"] },
}

type Work = { title: string; kind: string; description: string; tags: string[]; href: string; cta: string; icon: LucideIcon; image?: string; tint: string }

// ✏️ Add a new work here and it shows up on the page. `image` is optional (a file in /public).
const WORKS: Work[] = [
  {
    title: "VEXORA",
    kind: "Gaming news site",
    description: "News, guides, honest reviews, downloads and gear picks, all from the player's perspective.",
    tags: ["Gaming", "News", "Guides", "Reviews"],
    href: "https://vexora.subit.site/",
    cta: "Visit site",
    icon: Gamepad2,
    image: "/vexora-site.webp",
    tint: "#c6f432",
  },
  {
    title: "NOIRÉ",
    kind: "Restaurant website",
    description: "A premium contemporary restaurant site: elegant, dark and built around the food, the ingredients and the evening.",
    tags: ["Restaurant", "Web Design", "Landing Page"],
    href: "https://noire.subit.site/",
    cta: "Visit site",
    icon: Utensils,
    image: "/noire-preview.webp",
    tint: "#d6b98c",
  },
  {
    title: "subit.site",
    kind: "Personal portfolio",
    description: "This website: designed and built from scratch with Next.js, Tailwind and Framer Motion.",
    tags: ["Next.js", "Tailwind", "Framer Motion"],
    href: "https://github.com/subitcyber-hash/subit",
    cta: "View code",
    icon: Code2,
    image: "/hero-bg-1920.webp",
    tint: "#a5d8ff",
  },
]

export default function PortfolioPage() {
  return (
    <main className="relative min-h-screen overflow-hidden px-6 pb-28 pt-10">
      <style>{`
        .pf-bg{position:absolute;inset:0;pointer-events:none;background:
          radial-gradient(60% 35% at 50% 0%,color-mix(in srgb,var(--site-accent) 20%,transparent),transparent 70%)}
        .pf-in{animation:pf-in .6s cubic-bezier(.16,1,.3,1) both}
        @keyframes pf-in{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
        .pf-back{display:inline-flex;align-items:center;gap:8px;padding:10px 20px 10px 16px;border-radius:999px;font-size:14px;font-weight:500;
          color:var(--foreground);text-decoration:none;background:color-mix(in srgb,var(--foreground) 6%,transparent);
          border:1px solid color-mix(in srgb,var(--foreground) 16%,transparent);transition:border-color .25s,color .25s,background .25s,transform .25s}
        .pf-back:hover{color:var(--site-accent);border-color:var(--site-accent);background:color-mix(in srgb,var(--site-accent) 12%,transparent)}
        .pf-back:active{transform:scale(.97)}
        .pf-back:focus-visible{outline:2px solid var(--site-accent);outline-offset:3px}
        .pf-back-arrow{transition:transform .25s}
        .pf-back:hover .pf-back-arrow{transform:translateX(-4px)}
        .pf-card{position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-height:340px;overflow:hidden;border-radius:24px;
          padding:28px;text-decoration:none;color:#fff;background:#0b0b0c;border:1px solid rgba(255,255,255,.1);isolation:isolate;
          transition:transform .35s cubic-bezier(.16,1,.3,1),border-color .3s,box-shadow .3s}
        .pf-card:hover{transform:translateY(-6px);border-color:color-mix(in srgb,var(--t) 70%,transparent);box-shadow:0 20px 60px -20px color-mix(in srgb,var(--t) 55%,transparent)}
        .pf-card:focus-visible{outline:2px solid var(--t);outline-offset:3px}
        .pf-media{position:absolute;inset:0;z-index:-1;background-size:cover;background-position:center;opacity:.65;transition:transform .7s ease,opacity .4s}
        .pf-card:hover .pf-media{transform:scale(1.06);opacity:.85}
        .pf-media.plain{opacity:1;background:radial-gradient(80% 70% at 85% 0%,color-mix(in srgb,var(--t) 28%,transparent),transparent 65%),linear-gradient(160deg,#16161a,#08080a)}
        .pf-shade{position:absolute;inset:0;z-index:-1;background:linear-gradient(to top,rgba(0,0,0,.92) 8%,rgba(0,0,0,.5) 55%,rgba(0,0,0,.15))}
        .pf-tag{border:1px solid rgba(255,255,255,.18);border-radius:999px;padding:4px 12px;font-size:12px;color:rgba(255,255,255,.75)}
        .pf-cta{display:inline-flex;align-items:center;gap:6px;font-size:14px;font-weight:600;color:var(--t)}
        @media (prefers-reduced-motion:reduce){.pf-in{animation:none}.pf-card,.pf-media{transition:none}}
      `}</style>
      <div className="pf-bg" aria-hidden="true" />

      <div className="relative mx-auto max-w-7xl">
        <Link href="/" className="pf-back pf-in mb-10">
          <ArrowLeft size={16} className="pf-back-arrow" /> Back to home
        </Link>

        <header className="pf-in mb-12" style={{ animationDelay: ".05s" }}>
          <span className="mb-3 block text-sm font-medium uppercase tracking-widest text-muted-foreground">Selected work</span>
          <h1 className="mb-4 text-4xl font-bold tracking-tight text-foreground sm:text-6xl">Portfolio</h1>
          <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Websites I designed and built, from gaming news to restaurants. Click a project to open it live.
          </p>
        </header>

        <section aria-label="Projects" className="grid gap-5 sm:grid-cols-2">
          {WORKS.map((w, i) => {
            const Icon = w.icon
            return (
              <a
                key={w.title}
                href={w.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`pf-card pf-in ${i === WORKS.length - 1 && WORKS.length % 2 === 1 ? "sm:col-span-2" : ""}`}
                style={{ ["--t" as string]: w.tint, animationDelay: `${0.1 + i * 0.08}s` }}
              >
                <div className={`pf-media ${w.image ? "" : "plain"}`} style={w.image ? { backgroundImage: `url(${w.image})` } : undefined} aria-hidden="true" />
                <div className="pf-shade" aria-hidden="true" />
                <div className="mb-3 flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em]" style={{ color: w.tint }}>
                  <Icon size={16} /> {w.kind}
                </div>
                <h2 className="mb-2 text-3xl font-black tracking-wide sm:text-4xl">{w.title}</h2>
                <p className="mb-4 max-w-lg text-sm leading-relaxed text-white/75 sm:text-base">{w.description}</p>
                <div className="flex flex-wrap items-center gap-2">
                  {w.tags.map((t) => (
                    <span key={t} className="pf-tag">{t}</span>
                  ))}
                  <span className="pf-cta ml-auto">
                    {w.cta} <ArrowUpRight size={16} />
                  </span>
                </div>
              </a>
            )
          })}
        </section>

        <section className="pf-in glass-light mt-14 flex flex-col items-start gap-4 rounded-3xl p-8 sm:flex-row sm:items-center sm:justify-between" style={{ animationDelay: ".4s" }}>
          <div>
            <h2 className="mb-1 text-xl font-semibold text-foreground">Want a website like these?</h2>
            <p className="text-sm text-muted-foreground">Coding, web design, video editing and graphic design. Let&apos;s make something.</p>
          </div>
          <a href="mailto:subitfuego@subit.site" className="inline-flex items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition-transform hover:scale-105">
            <Mail size={16} /> Get in touch
          </a>
        </section>
      </div>
    </main>
  )
}
