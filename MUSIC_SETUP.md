# "Currently listening" card (ListenBrainz)

Last.fm now needs a paid Pro plan for API keys, so the card uses **ListenBrainz** — free, open, and its public listening
data needs **no API key**.

1. Make a free account at https://listenbrainz.org (username used on the site: `subynx`).
2. Connect Spotify: https://listenbrainz.org/settings/music-services/details/ → Spotify → Connect.
3. Profile privacy: https://listenbrainz.org/settings/ — leave your listens public.
4. Play something on Spotify. Within ~a minute it shows on your profile and on the site.

Optional: set `LISTENBRAINZ_USERNAME` in Vercel to use a different username (default `subynx`).

Troubleshooting: the card tells you the reason when it fails (`lb_user_not_found` = wrong username).
