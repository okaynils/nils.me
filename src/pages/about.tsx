import media from "../../content/media.json";
import { Layout, Row, Section } from "../components/layout";

const cornerstones = [
  { year: "2001", text: "i was born in switzerland" },
  { year: "2017", text: "apprenticeship as a software engineer at swiss post and postfinance" },
  { year: "2021", text: "high school diploma (matura)" },
  { year: "2022", text: "bachelor's in data science and ai (i wish it was less buzzwordy)" },
  { year: "2024", text: "started building turbine, which will hopefully be out for everyone very soon" },
  { year: "2025", text: "moved to sweden for my master's in statistics and machine learning" },
  { year: "2025", text: "joined the liu formula student driverless team" },
];

const likes = [
  "drawing", "reading books", "hiking", "lifting", "road biking", "running", "skateboarding",
  "robot perception", "architecture", "conservation", "birds", "moths",
];

const elsewhere = [
  { name: "github", href: "https://github.com/okaynils" },
  { name: "x", href: "https://x.com/okaynils" },
  { name: "strava", href: "https://www.strava.com/athletes/116522759" },
  { name: "spotify", href: "https://open.spotify.com/user/tofusandwich4" }
];

const link = "text-accent underline decoration-accent/35 underline-offset-[3px] hover:decoration-accent";

export function About() {
  return (
    <Layout current="about">
      <Section label="cornerstones">
        <ul>
          {cornerstones.map((c) => (
            <Row key={c.text} lead={c.year} leadWidth="w-9">
              <span className="text-ink">{c.text}</span>
            </Row>
          ))}
        </ul>
        <p className="mt-1.5 text-xs text-ink-3">to get to know about the interesting and exciting things that happened between these, you will have to talk to me in person ;)</p>
      </Section>

      <Section label="things i like">
        <p className="text-ui leading-6 text-ink">
          {likes.map((like, i) => (
            <span key={like}>
              {like}
              {i < likes.length - 1 ? <span className="text-ink-3"> · </span> : null}
            </span>
          ))}
        </p>
        <div className="mt-3 grid gap-3 min-[520px]:grid-cols-[2fr_3fr] min-[520px]:gap-x-5">
          <TitleList heading="favorite movies" entries={media.movies.favorites} />
          <TitleList heading="recently watched" entries={media.movies.log}
            profile={<a className="hover:text-accent" href="https://letterboxd.com/okaynils/">letterboxd ↗</a>} />
          {media.books.current.length > 0 && (
            <TitleList heading="currently reading" entries={media.books.current} wide
              profile={<a className="hover:text-accent" href="https://www.goodreads.com/user/show/70064031-nils-fahrni">goodreads ↗</a>} />
          )}
        </div>
      </Section>

      <Section label="values">
        <p className="text-ui leading-6 text-ink-2">
          i try to be as renaissance as possible. life feels pretty short, so becoming a polymath feels like the right
          thing to do: a handful of things i think hard about, ideally ones that become a career, and room for new
          hobbies to rotate through the rest. underneath it sits the belief that people are fundamentally good, which
          makes nearly everyone worth getting to know.
        </p>
      </Section>

      <Section id="elsewhere" label="elsewhere">
        <ul>
          {elsewhere.map((place) => (
            <Row key={place.name} href={place.href} external>
              <span className="text-ink">{place.name}</span>
            </Row>
          ))}
        </ul>
        <p className="mt-1.5 text-xs text-ink-3">nilsfahrni [at] protonmail [dot] com, or reach me through mutuals</p>
      </Section>

      <Section label="this site">
        <p className="text-ui leading-6 text-ink-2">
          static html, prerendered from react and{" "}
          <a className={link} href="https://ui.nils.me/">nils/ui</a>. it used to be hand-written html with a few lines
          of css; that's still in the{" "}
          <a className={link} href="https://github.com/okaynils/nils.me">git history</a>.
        </p>
      </Section>
    </Layout>
  );
}

type Entry = {
  title: string;
  href: string;
  cover?: string | null;
  year?: string | null;
  author?: string;
  date?: string;
  rating?: number;
};

const shortDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
});

function TitleList({ heading, entries, wide, profile }: {
  heading: string;
  entries: Entry[];
  wide?: boolean;
  profile?: React.ReactNode;
}) {
  return (
    <div className={wide ? "col-span-full min-w-0" : "min-w-0"}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-1 font-mono text-xs text-ink-3">
        <h3 className="font-mono text-xs text-ink-2">{heading}</h3>
        {profile}
      </div>
      <ul className={wide && entries.length > 1 ? "grid gap-x-5 min-[520px]:grid-cols-2" : undefined}>
        {entries.map(({ title, href, cover, year, date, rating, author }) => (
          <li key={href + (date ?? "")}>
            <a href={href} className="-mx-1.5 flex min-h-[50px] items-center gap-2 rounded-ui px-1.5 py-px hover:bg-hover focus-visible:bg-hover">
              {cover && (
                <img src={cover} alt="" width={28} height={42} loading="lazy"
                  className="h-[42px] w-7 shrink-0 rounded-[2px] object-cover"
                  onError={event => { event.currentTarget.hidden = true; }} />
              )}
              <span className="min-w-0">
                <span className="block text-ui leading-4 text-ink" title={title}>{author ? title.split(": ")[0] : title}</span>
                <span className="block font-mono text-xs leading-4 text-ink-3 lowercase">
                  {date ? <time dateTime={date}>{shortDate.format(new Date(date))}</time> : author ?? year}
                  {rating ? <span className="text-ink-2"> · {rating} ★</span> : null}
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
