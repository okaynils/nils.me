import { ListeningNow } from "../components/listening-now";
import { LocalTime } from "@nils/ui";
import { Layout, Row, Section } from "../components/layout";
import { notes } from "../notes";
import { Moth } from "../components/moth";

const projects = [
  { name: "fs-openpilot", href: "https://github.com/okaynils/fs-openpilot", about: "end-to-end formula student driving for everyone" },
  { name: "fs-cone-kit", href: "https://github.com/okaynils/fs-cone-kit", about: "computer vision pipeline for formula student teams" },
  { name: "lil memory", href: "https://lilmemory.nils.me/", about: "local, markdown-based memory for agents" },
  { name: "turbine", href: "https://turbine.so/", about: "agentic autopilot for your calendar, todos and email" },
  { name: "notchjam", href: "https://notchjam.nils.me/", about: "spotify lyrics in your mac's notch" },
  { name: "nils/ui", href: "https://ui.nils.me/", about: "my ui kit, which this site is built with" },
];

const playlists = [
  { name: "you still wired in?", href: "https://open.spotify.com/playlist/7hf5AgLvr3xQreZTEgTJKA", about: "study and work" },
  { name: "frog pond", href: "https://open.spotify.com/playlist/2Imr2xjwFhowul5fbRrsrR" },
  { name: "midwest", href: "https://open.spotify.com/playlist/0YPcPdEEgp4A9CBpDJzIyt" },
];

export function Home() {
  return (
    <Layout current="home">
      <p className="text-base leading-6 text-ink">
        master's student in statistics and machine learning at linköping university, sweden. <br/>i build the slam system and other computer vision systems for the liu formula student driverless team.
      </p>
      <p className="mt-2 text-base leading-6 text-ink">
        i want to spend my career teaching machines to understand the physical world. next fall, i'll be joining comma ai in san diego on a mission to make driving more chill.
      </p>
      <LocalTime timeZone="Europe/Stockholm" label="linköping" showDifference className="mt-2 lowercase" />

      <Section id="now" label="now">
        <ul>
          {projects.map((p) => (
            <Row key={p.name} lead={<span className="text-ink">{p.name}</span>} href={p.href} external>
              <span className="text-ink-2">{p.about}</span>
            </Row>
          ))}
        </ul>
      </Section>

      <Section id="writing" label="writing">
        <ul>
          {notes.map((note) => (
            <Row key={note.slug} lead={<time dateTime={note.date}>{note.date}</time>} href={`/notes/${note.slug}`}>
              <span className="text-ink">{note.title}</span>
            </Row>
          ))}
        </ul>
      </Section>

      <Section id="listening" label="listening">
        <ListeningNow />
        <ul>
          {playlists.map((p) => (
            <Row key={p.name} href={p.href} external>
              <span className="text-ink">{p.name}</span>
              {p.about ? <span className="text-ink-3"> · {p.about}</span> : null}
            </Row>
          ))}
        </ul>
      </Section>

      <Moth />
    </Layout>
  );
}
