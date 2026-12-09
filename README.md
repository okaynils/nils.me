# nils.me

My personal website. React + [nils/ui](https://ui.nils.me), prerendered to static HTML.

```bash
bun install      # expects the ui repo checked out at ../ui
bun run dev      # http://localhost:5173
bun run build    # static site in dist/
```

## Spotify listening row

The site reads public track metadata from a Cloudflare Worker. One SQLite-backed Durable Object caches playback for 30 seconds across visitors and stores rotated refresh tokens.

1. Create a Spotify Personal app on your Premium account. Authorize your own account using the [Authorization Code flow](https://developer.spotify.com/personal/documentation/web-api/tutorials/user-authorization) with `user-read-currently-playing user-read-recently-played`.
2. From `listening-worker/`, authenticate with `npx wrangler login` and deploy with `npx wrangler deploy` on Workers Free. Set each secret using `npx wrangler secret put NAME`: `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, and `SPOTIFY_REFRESH_TOKEN`. Renew the refresh-token secret when the Spotify grant expires.
3. Set the GitHub Actions repository variable `VITE_LISTENING_ENDPOINT` to the deployed workers.dev URL followed by `/listening`, then run the Site workflow. For local development set the same variable in your shell before starting Vite.

## Pages

- `/`: intro, what I'm working on, writing, playlists (`src/pages/home.tsx`)
- `/about`: cornerstones, likes, values, links (`src/pages/about.tsx`)
- `/notes/<slug>`: one per file in `content/notes/`

## Writing a note

Add `content/notes/<slug>.md`:

```md
---
title: a lowercase title
date: 2026-10-30
---

Text. An image on its own line becomes a figure, captioned with its alt text:

![The Monk by the Sea - Caspar David Friedrich](/images/posts/monk-by-the-sea.jpg)
```

It shows up on the home page, in `feed.xml`, and gets older/newer links. Images go in `public/images/posts/`.
