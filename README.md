# nils.me

My personal website. React + [nils/ui](https://ui.nils.me), prerendered to static HTML.

```bash
bun install      # expects the ui repo checked out at ../ui
bun run dev      # http://localhost:5173
bun run build    # static site in dist/
```

## Spotify listening row

The site reads public track metadata from a Cloudflare Worker. One SQLite-backed Durable Object caches playback for 30 seconds across visitors and stores rotated refresh tokens.

1. Create a Spotify Personal app on your Premium account and register `http://127.0.0.1:8888/callback` as its redirect URI.
2. From `listening-worker/`, authenticate with `npx wrangler login` and deploy with `npx wrangler deploy` on Workers Free. Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` with `npx wrangler secret put NAME`. Run `python3 authorize.py` and approve playback access in your browser. The helper installs `SPOTIFY_REFRESH_TOKEN` directly through Wrangler. Repeat it when Spotify authorization expires.
3. Set the GitHub Actions repository variable `VITE_LISTENING_ENDPOINT` to the deployed workers.dev URL followed by `/listening`, then run the Site workflow. For local development set the same variable in your shell before starting Vite.

## About page favorites and diary

Run `python3 scripts/media.py` to refresh `content/media.json`. The Pages workflow does this before publishing and daily at 05:23 UTC. Each list keeps its previous entries if the source fails. A valid empty Goodreads shelf clears its list. Edit the JSON to remove stale entries.

The movie log uses Letterboxd RSS. Profile pins come from the public profile HTML when accessible. Goodreads uses only the public `currently-reading` widget. The site parses the widget markup at build time without executing third-party scripts.

For a private Goodreads profile, keep the library export outside the repository and run `python3 scripts/media.py ~/Downloads/goodreads_library_export.csv`. This imports up to four currently reading entries.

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
