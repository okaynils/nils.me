import { useEffect, useRef, useState } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Section } from "./layout";

type Harbor = { days: number; light: (night: boolean) => void; move: (offset: number) => void };

export function WorldPostcard() {
  const [night, setNight] = useState(false);
  const [day, setDay] = useState<number>();
  const [failed, setFailed] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const view = useRef<Harbor | null>(null);

  useEffect(() => {
    const node = canvas.current!;
    const controller = new AbortController();
    const { signal } = controller;
    const observer = new IntersectionObserver(async ([entry]) => {
      if (!entry?.isIntersecting || signal.aborted) return;
      observer.disconnect();
      try {
        // Published by the separate world repo alongside its block data.
        const url = "/world/harbor.js";
        const { mount } = await import(/* @vite-ignore */ url);
        if (signal.aborted) return;
        const harbor: Harbor = await mount(node, signal, false);
        if (signal.aborted) return;
        view.current = harbor;
        setDay(harbor.days);
      } catch {
        if (!signal.aborted) {
          controller.abort();
          setFailed(true);
        }
      }
    }, { rootMargin: "300px" });
    observer.observe(node);
    return () => { observer.disconnect(); controller.abort(); view.current = null; };
  }, []);

  return (
    <Section id="forever-world" label="my forever world">
      <p className="mb-3 text-ui leading-6 text-ink-2">
        a forever world is one minecraft save you keep coming back to. this is my meditative outlet,
        kind of like a painting that evolves over time. beta 1.7.3 is a comfort pick from my childhood.
      </p>
      <div className="relative">
        <a href={night ? "/world/#143,155,70,82,135,35,1" : "/world/#143,155,70,82,135,35,0"}
          className="group block rounded-ui focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <div className="relative h-[clamp(180px,40vw,228px)] w-full overflow-hidden rounded-box bg-hover">
            <canvas ref={canvas} aria-label="Isometric view of my Minecraft harbor"
              onPointerMove={e => {
                if (e.pointerType !== "mouse") return;
                const box = e.currentTarget.getBoundingClientRect();
                view.current?.move(2 * (e.clientX - box.left) / box.width - 1);
              }}
              onPointerLeave={() => view.current?.move(0)}
              className="absolute inset-0 h-full w-full" />
            {day === undefined && (failed
              ? <img className="absolute inset-0 h-full w-full object-contain" alt="Map of my world" src="/world/atlas.png" />
              : <span className="absolute inset-0 grid place-items-center font-mono text-xs text-ink-3">loading the harbor…</span>)}
          </div>
          <span className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-xs">
            <span className="text-ink-2">minecraft b1.7.3{day !== undefined && <span className="text-ink-3"> · day {day}</span>}</span>
            <span className="text-accent group-hover:underline">explore in 3d ↗</span>
          </span>
        </a>
        {day !== undefined && <button type="button" onClick={() => { view.current?.light(!night); setNight(!night); }}
          aria-label={night ? "Switch to daytime" : "Switch to nighttime"}
          title={night ? "sunrise" : "lights on"}
          className="absolute right-2 top-2 grid size-8 cursor-pointer place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white">
          {night ? <SunIcon size={17} /> : <MoonIcon size={17} />}
        </button>}
      </div>
    </Section>
  );
}
