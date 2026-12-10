// ✏️ Edit this file to change the "Anime" section on the site.
//  - `watching`: what you're watching right now (shown big, with a status line)
//  - `favorites`: your all-time favorites (shown as cards)
// `image` is optional: a file in /public (e.g. "/luffy.webp"). Without one the card shows a gradient.

export type Anime = { title: string; note: string; image?: string; pos?: string }

export const watching: Anime = {
  title: "One Piece",
  note: "Currently watching",
  image: "/luffy.webp",
  pos: "50% 35%",
}

export const favorites: Anime[] = [
  { title: "Attack on Titan", note: "Eren Yeager", image: "/eren.webp", pos: "50% 30%" },
  { title: "Vagabond", note: "Musashi's path", image: "/hero-reveal.webp", pos: "50% 40%" },
  { title: "One Piece", note: "Straw Hat crew", image: "/luffy.webp", pos: "50% 40%" },
]
