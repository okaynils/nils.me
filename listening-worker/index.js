export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== "/listening") return new Response(null, { status: 404 });
    if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
    return env.PLAYER.get(env.PLAYER.idFromName("spotify")).fetch(request);
  },
};

export class Player {
  constructor(state, env) {
    this.storage = state.storage;
    this.env = env;
  }

  async fetch() {
    if (!this.cached || Date.now() >= this.cached.until) {
      this.pending ??= this.update().finally(() => { this.pending = null; });
      await this.pending;
    }
    const { track, status } = this.cached;
    return Response.json(track, { status, headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": status === 200 ? "public, max-age=30" : "no-store",
    } });
  }

  async update() {
    try {
      const current = await this.spotify("currently-playing");
      let track = current?.is_playing && current.item?.type === "track" ? current.item : null;
      const nowPlaying = Boolean(track);
      let playedAt;
      if (!track) {
        const recent = await this.spotify("recently-played?limit=1");
        const play = recent?.items?.[0];
        track = play?.track;
        if (play) playedAt = Math.floor(Date.parse(play.played_at) / 1000);
      }
      this.cached = { until: Date.now() + 30_000, status: 200, track: track ? {
        title: track.name, artist: track.artists.map(a => a.name).join(", "),
        artwork: track.album?.images?.at(-1)?.url, href: track.external_urls.spotify,
        nowPlaying, playedAt,
      } : null };
    } catch (error) {
      this.cached = { until: Date.now() + (error.retryMs || 30_000), status: 503, track: null };
    }
  }

  async spotify(path, retry = true) {
    if (!this.token || Date.now() >= this.token.until) await this.refresh();
    const res = await fetch("https://api.spotify.com/v1/me/player/" + path, {
      headers: { Authorization: "Bearer " + this.token.value },
    });
    if (res.status === 401 && retry) {
      this.token = null;
      return this.spotify(path, false);
    }
    if (!res.ok) {
      const error = new Error("Spotify HTTP " + res.status);
      error.retryMs = Number(res.headers.get("Retry-After")) * 1000;
      throw error;
    }
    return res.status === 204 ? null : res.json();
  }

  async refresh() {
    const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = this.env;
    // A replacement consent grant overrides any rotated token from the previous grant.
    const stored = await this.storage.get("grant");
    const grant = stored?.initial === SPOTIFY_REFRESH_TOKEN ? stored.current : SPOTIFY_REFRESH_TOKEN;
    const res = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { Authorization: "Basic " + btoa(SPOTIFY_CLIENT_ID + ":" + SPOTIFY_CLIENT_SECRET) },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: grant }),
    });
    if (!res.ok) throw new Error("Spotify authorization failed");
    const token = await res.json();
    if (token.refresh_token) {
      await this.storage.put("grant", { initial: SPOTIFY_REFRESH_TOKEN, current: token.refresh_token });
    }
    this.token = { value: token.access_token, until: Date.now() + (token.expires_in - 60) * 1000 };
  }
}
