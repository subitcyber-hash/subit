// Server-only music helper. (File name kept from the old Last.fm version — Last.fm now needs a paid Pro plan for API keys.)
// Uses ListenBrainz: a free, open Last.fm alternative whose public listening data needs NO API key.
// Connect Spotify at https://listenbrainz.org/settings/music-services/details/ and your plays show up here.

export type Track = { title: string; artist: string; album: string; image: string | null; url: string | null }
export type NowPlaying =
  | { status: "playing"; track: Track }
  | { status: "last"; track: Track; playedAt?: string }
  | { status: "empty" | "unconfigured" }
  | { status: "error"; reason?: string }

type LbMeta = {
  artist_name?: string
  track_name?: string
  release_name?: string
  additional_info?: { origin_url?: string; spotify_id?: string; release_mbid?: string; caa_release_mbid?: string; caa_id?: number }
  mbid_mapping?: { release_mbid?: string; caa_release_mbid?: string; caa_id?: number }
}
type LbListen = { track_metadata?: LbMeta; listened_at?: number; playing_now?: boolean }

export class LastfmError extends Error {
  reason: string
  constructor(reason: string) {
    super(reason)
    this.reason = reason
  }
}

const LB = "https://api.listenbrainz.org/1"

export const config = () => ({
  user: (process.env.LISTENBRAINZ_USERNAME || "subynx").trim(),
})
export const isConfigured = () => /^[\w.\-@ ]{1,64}$/.test(config().user)

const https = (u?: string | null) => (u && u.startsWith("https://") ? u : null)

export function toTrack(l: LbListen | undefined | null): Track | null {
  const m = l?.track_metadata
  const title = m?.track_name?.trim()
  if (!m || !title) return null
  const ai = m.additional_info
  const mbid = m.mbid_mapping?.caa_release_mbid || ai?.caa_release_mbid || m.mbid_mapping?.release_mbid || ai?.release_mbid
  const spotify = ai?.spotify_id && /^https:\/\/open\.spotify\.com\//.test(ai.spotify_id) ? ai.spotify_id : null
  return {
    title,
    artist: (m.artist_name || "").trim() || "Unknown artist",
    album: (m.release_name || "").trim(),
    image: mbid && /^[0-9a-f-]{36}$/i.test(mbid) ? `https://coverartarchive.org/release/${mbid}/front-500` : null,
    url: spotify || https(ai?.origin_url),
  }
}

const cleanTitle = (t: string) => t.replace(/\s+-\s+(remaster(ed)?|.*mix|.*version|.*edit|live).*$/i, "").replace(/\s*[([].*?[)\]]/g, "").trim()

// If there is no cover on file, ask Deezer's public search (no key needed).
async function findCover(track: Track): Promise<string | null> {
  try {
    const q = `artist:"${track.artist}" track:"${cleanTitle(track.title)}"`
    const r = await fetch(`https://api.deezer.com/search?${new URLSearchParams({ q, limit: "1" })}`, { cache: "no-store", signal: AbortSignal.timeout(4000) })
    const d = (await r.json()) as { data?: { album?: { cover_xl?: string; cover_big?: string } }[] }
    const a = d.data?.[0]?.album
    return https(a?.cover_xl || a?.cover_big)
  } catch {
    return null
  }
}

async function lb<T>(path: string): Promise<T | null> {
  let res: Response
  try {
    res = await fetch(`${LB}${path}`, { cache: "no-store", signal: AbortSignal.timeout(8000), headers: { Accept: "application/json" } })
  } catch {
    throw new LastfmError("network")
  }
  if (res.status === 404) throw new LastfmError("lb_user_not_found") // username does not exist
  if (res.status === 429) throw new LastfmError("lb_rate_limit")
  if (!res.ok) throw new LastfmError(`http_${res.status}`)
  return (await res.json().catch(() => null)) as T | null
}

export async function fetchNowPlaying(): Promise<NowPlaying> {
  const { user } = config()
  const u = encodeURIComponent(user)

  // 1) is something playing right now?
  const now = await lb<{ payload?: { listens?: LbListen[] } }>(`/user/${u}/playing-now`)
  const playing = toTrack(now?.payload?.listens?.[0])
  if (playing) {
    if (!playing.image) playing.image = await findCover(playing)
    return { status: "playing", track: playing }
  }

  // 2) otherwise the most recent listen
  const recent = await lb<{ payload?: { listens?: LbListen[] } }>(`/user/${u}/listens?count=1`)
  const first = recent?.payload?.listens?.[0]
  const track = toTrack(first)
  if (!track) return { status: "empty" }
  if (!track.image) track.image = await findCover(track)
  return { status: "last", track, playedAt: first?.listened_at ? new Date(first.listened_at * 1000).toISOString() : undefined }
}
