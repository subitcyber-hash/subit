"use client"

import { Navbar } from "@/components/navbar"
import { Hero } from "@/components/hero"
import { About } from "@/components/about"
import { WhatSection, ShowcaseSection, EnterSection, LightPanelSection } from "@/components/lenis-sections"
import { Socials } from "@/components/socials"
import { Terminal } from "@/components/terminal"
import { Contact } from "@/components/contact"
import { Footer } from "@/components/footer"
import { Scroll3D } from "@/components/scroll-3d"

export default function Home() {
  return (
    <>
    <Scroll3D />
    <main className="relative z-[1] min-h-screen overflow-x-clip">
      <Navbar />
      <Hero />
      <WhatSection />
      <About />
      <ShowcaseSection />
      <EnterSection />
      <LightPanelSection />
      <div className="s3d s3d-b"><Socials /></div>
      <div className="s3d s3d-a"><Terminal /></div>
      <div className="s3d s3d-c"><Contact /></div>
      <Footer />
    </main>
    </>
  )
}
