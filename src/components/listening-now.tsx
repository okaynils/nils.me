import { useEffect, useState } from "react";
import { NowPlaying } from "@nils/ui";

const ENDPOINT = import.meta.env.VITE_LISTENING_ENDPOINT;
const POLL_MS = 30_000;

interface Scrobble {
  title: string;
  artist: string;
  artwork?: string;
  href: string;
  nowPlaying: boolean;
  /** Unix seconds; only for finished plays. */
  playedAt?: number;
}

type Status = { kind: "loading" } | { kind: "offline" } | { kind: "ok"; scrobble: Scrobble | null };

async function latest(): Promise<Scrobble | null> {
  if (!ENDPOINT) throw new Error("Missing listening endpoint");
  const res = await fetch(ENDPOINT);
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function ListeningNow() {
  const [status, setStatus] = useState<Status>({ kind: "loading" });

  useEffect(() => {
    let timer = 0;
    let stopped = false;

    async function poll() {
      if (document.visibilityState === "visible") {
        try {
          const scrobble = await latest();
          if (!stopped) setStatus({ kind: "ok", scrobble });
        } catch {
          if (!stopped) setStatus({ kind: "offline" });
        }
      }
      if (!stopped) timer = window.setTimeout(poll, POLL_MS);
    }

    // Catch up straight away when the tab comes back instead of waiting a poll.
    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      clearTimeout(timer);
      poll();
    };

    poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (status.kind === "loading") return <NowPlaying variant="row" track={null} loading className="max-w-none" />;

  const s = status.kind === "ok" ? status.scrobble : null;
  if (s?.nowPlaying) {
    return (
      <NowPlaying
        variant="row"
        track={{ title: s.title, artist: s.artist, artwork: s.artwork, href: s.href }}
        className="max-w-none [&_.text-xs]:lowercase"
      />
    );
  }

  // Not playing: say so, and what played last. The component's own idle copy
  // is sentence case; the site speaks lowercase.
  return (
    <div className="flex h-7 min-w-0 items-center gap-2 text-ui text-ink-3">
      {s?.artwork ? (
        <img src={s.artwork} alt="" className="size-5 shrink-0 rounded-[3px] opacity-60 grayscale" />
      ) : (
        <span aria-hidden className="size-5 shrink-0 rounded-[3px] bg-panel" />
      )}
      <span className="min-w-0 flex-1 truncate">
        {status.kind === "offline" ? (
          "listening activity unavailable"
        ) : s ? (
          <>
            last played{" "}
            <a href={s.href} className="text-ink-2 hover:text-ink">{s.title}</a>
            <span> · {s.artist}</span>
          </>
        ) : (
          "nothing playing right now"
        )}
      </span>
      {s?.playedAt ? <span className="shrink-0 font-mono text-xs tabular-nums">{ago(s.playedAt)}</span> : null}
    </div>
  );
}

function ago(unix: number) {
  const minutes = Math.max(0, Math.round((Date.now() / 1000 - unix) / 60));
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)}h ago`;
  return `${Math.round(minutes / 1440)}d ago`;
}
