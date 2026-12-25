"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, Music, X, ChevronUp } from "lucide-react"

const PLAYLIST = [
  { id: 1,  title: "Iris",                    artist: "Pastel Ghost",        src: "/music/01-iris.m4a" },
  { id: 2,  title: "Fever (Slowed & Reverb)", artist: "Buckshot & Fakemink", src: "/music/02-fever.m4a" },
  { id: 3,  title: "Agora Hills",             artist: "Doja Cat",            src: "/music/03-agora-hills.m4a" },
  { id: 4,  title: "Faded (Slowed Remix)",    artist: "Alan Walker",         src: "/music/04-faded.m4a" },
  { id: 5,  title: "Impostor Syndrome",       artist: "Sidney Gish",         src: "/music/05-impostor.m4a" },
  { id: 6,  title: "Nuts (feat. Rainy Bear)", artist: "Lil Peep",            src: "/music/06-nuts.m4a" },
  { id: 7,  title: "Welcome and Goodbye",     artist: "Dream Ivory",         src: "/music/07-welcome.m4a" },
  { id: 8,  title: "Nope You're Too Late",    artist: "i already died",      src: "/music/08-nope.m4a" },
  { id: 9,  title: "The Less I Know Better",  artist: "Tame Impala",         src: "/music/09-less-i-know.m4a" },
  { id: 10, title: "Tesla",                   artist: "Eyedress & zzzahara", src: "/music/10-tesla.m4a" },
  { id: 11, title: "shedon tluvyou",          artist: "jdmfessh",            src: "/music/11-shedon'tluvyou.m4a" },
  { id: 12, title: "Tek It (Sped Up)",        artist: "Cafuné",              src: "/music/12-Tek It.m4a" },
  { id: 13, title: "Doubt",                   artist: "twenty one pilots",   src: "/music/13-doubt.m4a" },
  { id: 14, title: "Obsessed (Remix)",        artist: "Mariah Carey",        src: "/music/14-obsessed.m4a" },
  { id: 15, title: "IK U WRITE",                  artist: "dedwrite",          src: "/music/15-ik-u-write.m4a" },
  { id: 16, title: "7 Weeks & 3 Days",            artist: "yungatita",         src: "/music/16-7-weeks-3-days.mp3" },
  { id: 17, title: "Me llamaban bambam",          artist: "JuaoMan",           src: "/music/17-me-llamaban-bambam.m4a" },
  { id: 18, title: "Paparazzi",                   artist: "Lady Gaga",         src: "/music/18-paparazzi.m4a" },
  { id: 19, title: "Mama's Boy",                  artist: "Dominic Fike",      src: "/music/19-mamas-boy.mp3" },
  { id: 20, title: "Good Looking",                artist: "Suki Waterhouse",   src: "/music/20-good-looking.m4a" },
  { id: 21, title: "Join Me In Death",            artist: "HIM",               src: "/music/21-join-me-in-death.m4a" },
  { id: 22, title: "Kids",                        artist: "Current Joys",      src: "/music/22-kids.mp3" },
  { id: 23, title: "Total Eclipse of the Heart",  artist: "Bonnie Tyler",      src: "/music/23-total-eclipse.m4a" },
  { id: 24, title: "Last Christmas",              artist: "Wham!",             src: "/music/24-last-christmas.m4a" },
  { id: 25, title: "Bad Habit",                   artist: "Steve Lacy",        src: "/music/25-bad-habit.mp3" },
  { id: 26, title: "Snowman",                     artist: "Sia",               src: "/music/26-snowman.m4a" },
  { id: 27, title: "Not Allowed",                 artist: "TV Girl",           src: "/music/27-not-allowed.mp3" },
]

function formatTime(s: number) {
  if (isNaN(s)) return "0:00"
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60)
  return `${m}:${sec.toString().padStart(2, "0")}`
}

export function MusicPlayer() {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(true)
  const [progress, setProgress] = useState(0)
  const [duration, setDuration] = useState(0)
  const [currentTime, setCurrentTime] = useState(0)
  const [expanded, setExpanded] = useState(false)
  const [showPlaylist, setShowPlaylist] = useState(false)
  const [showUnmuteHint, setShowUnmuteHint] = useState(true)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const expandedRef = useRef(false)
  expandedRef.current = expanded
  const playerRef = useRef<HTMLDivElement>(null)

  const current = PLAYLIST[currentIndex]

  // Tell the rest of the site what is playing (the hero's live strip listens to this)
  useEffect(() => {
    const detail = { title: current.title, artist: current.artist, playing: isPlaying, muted: isMuted }
    ;(window as unknown as { __subitTrack?: unknown }).__subitTrack = detail
    window.dispatchEvent(new CustomEvent("subit:track", { detail }))
  }, [current, isPlaying, isMuted])

  // Click outside to close
  useEffect(() => {
    if (!expanded) return
    const handleClickOutside = (e: MouseEvent) => {
      if (playerRef.current && !playerRef.current.contains(e.target as Node)) {
        setExpanded(false)
        setShowPlaylist(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [expanded])

  // Setup audio on track change
  useEffect(() => {
    const audio = new Audio()
    audio.preload = "metadata" // do not download whole tracks on page load
    audio.src = current.src
    audio.volume = isMuted ? 0 : 0.7
    audioRef.current = audio

    audio.addEventListener("loadedmetadata", () => setDuration(audio.duration))
    audio.addEventListener("timeupdate", () => {
      if (!expandedRef.current) return // progress is only visible when the player is open
      setCurrentTime(audio.currentTime)
      setProgress((audio.currentTime / audio.duration) * 100 || 0)
    })
    audio.addEventListener("ended", () => nextTrack())

    audio.play().then(() => {
      setIsPlaying(true)
    }).catch(() => {})

    return () => {
      audio.pause()
      audio.src = ""
    }
  }, [currentIndex])

  useEffect(() => {
    if (!audioRef.current) return
    if (isPlaying) audioRef.current.play().catch(() => {})
    else audioRef.current.pause()
  }, [isPlaying])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = isMuted ? 0 : 0.7
  }, [isMuted])

  // Hide unmute hint after 5 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowUnmuteHint(false), 5000)
    return () => clearTimeout(timer)
  }, [])

  const nextTrack = useCallback(() => {
    setCurrentIndex(i => (i + 1) % PLAYLIST.length)
  }, [])

  const prevTrack = useCallback(() => {
    setCurrentIndex(i => (i - 1 + PLAYLIST.length) % PLAYLIST.length)
  }, [])

  const seek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current) return
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = (e.clientX - rect.left) / rect.width
    audioRef.current.currentTime = pct * duration
  }

  const handleUnmute = () => {
    setIsMuted(false)
    setShowUnmuteHint(false)
  }

  return (
    <motion.div
      ref={playerRef}
      className="fixed bottom-6 right-6 z-50"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 1.5 }}
    >
      {/* Unmute hint tooltip */}
      <AnimatePresence>
        {showUnmuteHint && isMuted && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.9 }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-full right-0 mb-3 flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium text-white whitespace-nowrap"
            style={{
              background: "rgba(40,40,42,0.55)",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.4), 0 0 0 0.5px rgba(255,255,255,0.28), inset 0 1.5px 1px rgba(255,255,255,0.4), inset 0 -1px 1px rgba(255,255,255,0.08)",
            }}
          >
            <VolumeX size={12} className="text-white/60" />
            Music playing — tap to unmute
            <motion.button
              onClick={handleUnmute}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-white hover:bg-white/25 transition-colors"
            >
              Unmute
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait">
        {!expanded ? (
          /* ── Collapsed pill ── */
          <motion.button
            key="pill"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={() => setExpanded(true)}
            className="mp-pill flex items-center gap-3 rounded-full px-4 py-3 text-white transition-colors hover:bg-white/10"
            style={{
              background: "rgba(40,40,42,0.5)",
              backdropFilter: "blur(20px) saturate(180%)",
              WebkitBackdropFilter: "blur(20px) saturate(180%)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.4), 0 0 0 0.5px rgba(255,255,255,0.28), inset 0 1.5px 1px rgba(255,255,255,0.4), inset 0 -1px 1px rgba(255,255,255,0.08)",
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="flex items-end gap-0.5 h-4">
              {[1, 2, 3, 4].map(i => (
                <motion.div
                  key={i}
                  className="w-1 rounded-full bg-foreground"
                  animate={isPlaying && !isMuted
                    ? { height: ["4px", "16px", "8px", "14px", "4px"] }
                    : { height: "4px" }
                  }
                  transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
                />
              ))}
            </div>
            <div className="text-left max-w-[140px]">
              <p className="text-xs font-semibold text-foreground truncate">{current.title}</p>
              <p className="text-[10px] text-muted-foreground truncate">{current.artist}</p>
            </div>
            {isMuted
              ? <VolumeX size={14} className="text-muted-foreground" />
              : <Music size={14} className="text-muted-foreground" />
            }
          </motion.button>
        ) : (
          /* ── Expanded player ── */
          <motion.div
            key="player"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="w-72 rounded-[28px] p-4"
            style={{
              // Apple-style glass: dark tint keeps text readable over the page, strong blur frosts it
              background: "rgba(28,28,30,0.55)",
              backdropFilter: "blur(28px) saturate(180%)",
              WebkitBackdropFilter: "blur(28px) saturate(180%)",
              boxShadow:
                "0 24px 60px -12px rgba(0,0,0,0.6), 0 0 0 0.5px rgba(255,255,255,0.28), inset 0 1.5px 1px rgba(255,255,255,0.4), inset 0 -1px 1px rgba(255,255,255,0.08), inset 1px 0 1px rgba(255,255,255,0.12), inset -1px 0 1px rgba(255,255,255,0.12)",
            }}
          >
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <button
                onClick={() => setShowPlaylist(p => !p)}
                className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                <Music size={12} />
                Playlist
                <ChevronUp
                  size={12}
                  className={`transition-transform ${showPlaylist ? "" : "rotate-180"}`}
                />
              </button>
              <button
                onClick={() => { setExpanded(false); setShowPlaylist(false) }}
                className="rounded-full p-1 text-muted-foreground hover:text-foreground transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            {/* Muted banner */}
            <AnimatePresence>
              {isMuted && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-3"
                >
                  <div className="flex items-center justify-between rounded-2xl px-3 py-2" style={{ background: "rgba(255,255,255,0.08)", boxShadow: "inset 0 1px 0.5px rgba(255,255,255,0.25)" }}>
                    <div className="flex items-center gap-2">
                      <VolumeX size={13} className="text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">Muted</span>
                    </div>
                    <motion.button
                      onClick={handleUnmute}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      className="rounded-full bg-site-accent px-3 py-1 text-[10px] font-semibold text-site-accent-fg"
                    >
                      Unmute
                    </motion.button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Playlist */}
            <AnimatePresence>
              {showPlaylist && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden mb-4"
                >
                  <div className="max-h-48 overflow-y-auto space-y-1 scrollbar-hide">
                    {PLAYLIST.map((track, i) => (
                      <button
                        key={track.id}
                        onClick={() => { setCurrentIndex(i); setIsPlaying(true) }}
                        className={`w-full rounded-xl px-3 py-2 text-left transition-colors hover:bg-white/10 ${
                          i === currentIndex ? "bg-white/15" : ""
                        }`}
                      >
                        <p className={`text-xs font-medium truncate ${i === currentIndex ? "text-foreground" : "text-muted-foreground"}`}>
                          {track.title}
                        </p>
                        <p className="text-[10px] text-muted-foreground/60 truncate">{track.artist}</p>
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Animated bars */}
            <div className="mb-4 flex items-end justify-center gap-1 h-8">
              {[1,2,3,4,5,6,7,8].map(i => (
                <motion.div
                  key={i}
                  className="w-1.5 rounded-full bg-foreground/60"
                  animate={isPlaying && !isMuted
                    ? { height: [`${4 + (i%3)*6}px`, `${16 + (i%4)*8}px`, `${4 + (i%3)*6}px`] }
                    : { height: "4px" }
                  }
                  transition={{ duration: 0.6 + i * 0.1, repeat: Infinity, ease: "easeInOut" }}
                />
              ))}
            </div>

            {/* Track info */}
            <div className="mb-4 text-center">
              <p className="font-semibold text-foreground truncate">{current.title}</p>
              <p className="text-xs text-muted-foreground">{current.artist}</p>
            </div>

            {/* Progress bar */}
            <div className="mb-2">
              <div
                className="h-1.5 w-full cursor-pointer rounded-full bg-white/20 overflow-hidden"
                onClick={seek}
              >
                <motion.div
                  className="h-full rounded-full bg-site-accent"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between">
              <motion.button
                whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                onClick={() => setIsMuted(m => !m)}
                className="rounded-full p-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </motion.button>

              <div className="flex items-center gap-3">
                <motion.button
                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={prevTrack}
                  className="rounded-full p-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <SkipBack size={18} />
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={() => setIsPlaying(p => !p)}
                  className="rounded-full bg-site-accent p-3 text-site-accent-fg shadow-[0_4px_16px_rgba(0,0,0,0.4)]"
                >
                  {isPlaying ? <Pause size={18} /> : <Play size={18} fill="currentColor" />}
                </motion.button>

                <motion.button
                  whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                  onClick={nextTrack}
                  className="rounded-full p-2 text-muted-foreground hover:text-foreground transition-colors"
                >
                  <SkipForward size={18} />
                </motion.button>
              </div>

              <div className="w-8" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </motion.div>
  )
}