"use client"

import { Navbar } from "@/components/navbar"
import { Hero } from "@/components/hero"
import { Marquee } from "@/components/marquee"
import { About } from "@/components/about"
import { Projects } from "@/components/projects"
import { Socials } from "@/components/socials"
import { NowPlaying } from "@/components/now-playing"
import { Terminal } from "@/components/terminal"
import { Contact } from "@/components/contact"
import { Footer } from "@/components/footer"

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <Navbar />
      <Hero />
      <Marquee />
      <About />
      <Projects />
      <Socials />
      <NowPlaying />
      <Terminal />
      <Contact />
      <Footer />
    </main>
  )
}
