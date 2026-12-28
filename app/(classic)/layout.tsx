import { Anton, UnifrakturCook } from "next/font/google"
import { MusicPlayer } from "@/components/music-player"
import { LoadingScreen } from "@/components/loading-screen"
import { ScrollProgress } from "@/components/scroll-progress"
import { Spotlight } from "@/components/spotlight"
import { SmoothScroll } from "@/components/smooth-scroll"
import { HoverFx } from "@/components/hover-fx"
import { EasterEgg } from "@/components/easter-egg"
import { SfxListener } from "@/components/sfx"
import { Grain } from "@/components/grain"

const anton = Anton({ subsets: ["latin"], weight: "400", variable: "--font-anton", display: "swap" })
const blackletter = UnifrakturCook({ subsets: ["latin"], weight: "700", variable: "--font-black", display: "swap" })

// The original dark site (workshop house, /portfolio, /links) keeps all of its extras here.
// The new minimal home page lives outside this group and loads none of them.
export default function ClassicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${anton.variable} ${blackletter.variable}`}>
      <ScrollProgress />
      <LoadingScreen />
      <Spotlight />
      <SmoothScroll />
      <HoverFx />
      <EasterEgg />
      <SfxListener />
      <Grain />
      {children}
      <MusicPlayer />
    </div>
  )
}
