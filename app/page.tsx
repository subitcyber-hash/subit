"use client"

import { Navbar } from "@/components/navbar"
import { Hero } from "@/components/hero"
import { About } from "@/components/about"
import { SkillsChart } from "@/components/skills-chart"
import { Projects } from "@/components/projects"
import { Socials } from "@/components/socials"
import { Terminal } from "@/components/terminal"
import { Contact } from "@/components/contact"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <Navbar />
      <Hero />
      <About />
      <SkillsChart />
      <Projects />
      <Socials />
      <Terminal />
      <Contact />
      <Footer />
    </main>
  )
}
