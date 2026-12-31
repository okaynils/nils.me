import { useEffect, useState } from "react";
import { MoonIcon, SunIcon } from "@phosphor-icons/react";
import { Section } from "./layout";

export function WorldPostcard() {
  const [night, setNight] = useState(false);
  const [day, setDay] = useState<number>();
  useEffect(() => {
    const controller = new AbortController();
    fetch("/world/world.json", { signal: controller.signal })
      .then(r => r.ok ? r.json() : null)
      .then(data => { if (Number.isInteger(data?.days)) setDay(data.days); })
      .catch(() => {}); // The postcard works offline too.
    return () => controller.abort();
  }, []);

  return (
    <Section id="forever-world" label="my forever world">
      <div className="relative">
        <a href={night ? "/world/#142,155,70,82,162,29,1" : "/world/"}
          className="group block rounded-ui focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          <Harbor night={night} />
          <span className="mt-1.5 flex items-baseline justify-between gap-2 font-mono text-xs">
            <span className="text-ink-2">minecraft b1.7.3{day !== undefined && <span className="text-ink-3"> · day {day}</span>}</span>
            <span className="text-accent group-hover:underline">explore in 3d ↗</span>
          </span>
        </a>
        <button type="button" onClick={() => setNight(!night)}
          aria-label={night ? "Switch to daytime" : "Switch to nighttime"}
          title={night ? "sunrise" : "lights on"}
          className="absolute right-2 top-2 grid size-8 cursor-pointer place-items-center rounded-full bg-black/50 text-white hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white">
          {night ? <SunIcon size={17} /> : <MoonIcon size={17} />}
        </button>
      </div>
    </Section>
  );
}

// A tiny, block-by-block view of the harbor. The beacon leads into the map.
function Harbor({ night }: { night: boolean }) {
  const pair = (day: string, dusk: string) => night ? dusk : day;
  const light = pair("#fff4c4", "#ffca61");
  return (
    <svg viewBox="0 0 256 64" aria-hidden="true" shapeRendering="crispEdges"
      preserveAspectRatio="xMidYMid slice" className="block min-h-[112px] w-full rounded-box">
      <defs>
        <linearGradient id="horizon" x2="0" y2="1">
          <stop stopColor={pair("#71b9ed", "#111933")} />
          <stop offset="1" stopColor={pair("#ffeec4", "#65659b")} />
        </linearGradient>
        <g id="pine">
          <path fill="#694834" d="M-1 0v-12h2V0z" />
          <path fill={pair("#235e50","#112437")} d="M-6-3v-4h2v-3h-1v-3h2v-3h2v-3h3v4h2v3h1v3H4v2h2v4z" />
          <path fill={pair("#479044","#213b53")} d="M-6-5v-2h2v-3h-1v-3h2v-3h2v-3h2v6h-2v2h2v3h-4v3z" />
        </g>
        <g id="cloud" fill={pair("#fffdf0","#626895")}>
          <path d="M0 0v-2h5v-3h6v-3h12v4h5v2h8v2z" />
          <path opacity=".6" d="M4 0h28v1H4z" />
        </g>
      </defs>
      <path fill="url(#horizon)" d="M0 0h256v48H0z" />
      <path fill={light} d="M90 10h10v10H90z" />
      {night && <g fill="#fff4cf">
        <path fill="#292f53" d="M93 9h8v8h-8z" />
        {[12,25,39,54,61,83,109,121,128,146,174,195,206,221,229,244].map((x,i) =>
          <rect key={x} x={x} y={3+(i*13)%21} width="1" height="1" />)}
      </g>}
      <use href="#cloud" x="22" y="16"/><use href="#cloud" x="108" y="24"/>
      <use href="#cloud" x="187" y="14"/>
      <path fill={pair("#84b6b1","#3b4771")} d="M0 25h32v7h16v-6h13v-4h8v7h7v4h6v3h11v5h14v-4h9v-5h12v4h10v4h35v-6h18v-6h9v-6h10v5h5v3h8v-7h12v-7h21v32H0z"/>
      <path fill={pair("#507f76","#253453")} d="M0 36h71v3h7v3h16v3h48v-3h31v-3h14v-3h14v-5h7v3h9v-5h39v19H0z"/>
      <path fill={pair("#368bc0","#182e53")} d="M0 46h256v18H0z"/>
      <path fill={pair("#74cde1","#3c577b")} d="M0 46h256v1H0zM68 50h12v1H68zM114 53h14v1h-14zM132 59h13v1h-13zM39 61h16v1H39zM202 52h32v1h-32zM189 58h9v1h-9zM76 56h8v1h-8zM235 61h21v1h-21z"/>
      <path fill={light} opacity=".72" d="M90 47h10v1H90zM87 49h9v1h-9zM92 51h10v1H92zM89 54h9v1h-9zM94 57h7v1h-7zM85 60h10v1H85z"/>
      <path fill={pair("#79573d","#292638")} d="M0 34h39v6h31v5h9v4H66v4H42v4H0zM217 43h39v9h-24v-3h-15z"/>
      <path fill={pair("#78ad44","#31514b")} d="M0 32h39v6h31v4H34v-6H0zM209 42h15v-5h32v5h-27v3h-20z"/>
      {[[3,33],[12,35],[19,32],[29,35],[34,39],[67,40],[217,42],[226,38],[241,39],[251,38]].map(([x,y]) =>
        <use key={x} href="#pine" x={x} y={y} />)}
      <g fill={pair("#bd8047","#573b39")}>
        <path d="M39 32h23v12H39zM56 46h32v2H56zM66 45h2v7h-2zM83 45h2v7h-2z"/>
        <path fill="#522f2c" d="M36 34v-3h3v-3h3v-3h3v-3h11v3h3v3h3v3h3v3zM48 37h5v7h-5z"/>
        <path fill={pair("#ae4d32","#713c38")} d="M36 31h3v-3h3v-3h3v-3h11v3h3v3h3v3z"/>
        <path fill={light} d="M41 36h4v4h-4zM56 36h4v4h-4zM49 26h3v3h-3z"/>
      </g>
      <g fill={pair("#623d27","#171c2d")}>
        <path d="M111 48h13v2h-2v1h-9v-1h-2zM117 39h1v9h-1z"/>
        <path fill={light} d="M118 40h1v2h2v2h2v3h-5z"/>
      </g>
      <path fill={pair("#756c62","#292c43")} d="M138 54v-3h6v-4h7v-4h22v4h6v3h5v4z"/>
      <path fill={pair("#a69e88","#454661")} d="M138 54v-3h6v-4h7v-4h8v6h-6v3h-6v2z"/>
      <path fill={pair("#fff3da","#a5a9bc")} d="M152 47V32h2V19h15v13h2v15z"/>
      <path fill={pair("#cd4736","#8b3847")} d="M154 21h15v6h-15zM152 34h19v7h-19z"/>
      <path fill="#1b223b" opacity=".32" d="M164 19h5v13h2v15h-7z"/>
      <path fill="#393845" d="M158 47v-6h4v6zM158 29h3v3h-3zM150 17h23v3h-23zM153 10h17v7h-17zM150 10V8h4V6h5V3h4v3h6v2h4v2z"/>
      <path fill={light} d="M155 11h4v5h-4zM160 11h4v5h-4zM165 11h3v5h-3z"/>
      {night && <path fill="#ffe18b" opacity=".24" d="M155 11L76 4v23l79-11z"/>}
      <path fill={pair("#235b86","#111b32")} d="M142 54h40v2h-40zM152 58h19v1h-19zM161 61h12v1h-12z"/>
      <path className="harbor-ripples" fill={light} d="M151 55h11v1h-11zM156 57h9v1h-9zM153 60h6v1h-6zM163 62h4v1h-4z"/>
    </svg>
  );
}
