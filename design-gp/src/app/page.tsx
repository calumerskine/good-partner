import Link from "next/link";
import { SiteBar } from "@/components/site-bar";
import { DOCS, GROUPS, pageByHref } from "@/lib/docs";

const DIMS = [
  { id: "presence", name: "Presence", colour: "Cyan" },
  { id: "expression", name: "Expression", colour: "Red" },
  { id: "initiative", name: "Initiative", colour: "Orange" },
  { id: "resilience", name: "Resilience", colour: "Purple", lightInk: true },
  { id: "curiosity", name: "Curiosity", colour: "Lime" },
  { id: "reliability", name: "Reliability", colour: "Hot pink" },
];

// The reference pages are plain HTML outside the React tree, so they get <a>, not <Link>.
function PageCard({ href, kicker }: { href: string; kicker: string }) {
  const p = pageByHref(href)!;
  return (
    <a href={p.href} className="ledge card-link primary">
      <span className="overline kicker">{kicker}</span>
      <h3>{p.title}<span className="go" aria-hidden>→</span></h3>
      <p>{p.blurb}</p>
    </a>
  );
}

export default function Home() {
  return (
    <>
      <SiteBar current="/" />
      <main className="home">
        <section className="hero">
          <div className="glow" aria-hidden />
          <div>
            <span className="overline">Good Partner design system</span>
            <h1>Ledge</h1>
            <p>
              <b>Blush paper, navy ink, one lavender action</b>, six dimension colours. The app is <b>one tabletop</b>:
              a card is dealt each day, played, and kept.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element -- copied asset */}
          <img className="logo" src="/ledge/logo.png" alt="Good Partner logo" width={196} height={196} />
        </section>

        <div className="tiles" aria-label="The six dimensions">
          {DIMS.map((d) => (
            <div key={d.id} className={`tile ${d.lightInk ? "light-ink" : ""}`} style={{ ["--face" as string]: `var(--${d.id})`, ["--edge" as string]: `var(--${d.id}-ledge)` }}>
              <small>{d.colour}</small>{d.name}
            </div>
          ))}
        </div>

        <div className="section-head">
          <h2>Look and play</h2>
        </div>
        <div className="grid2">
          <PageCard href="/system" kicker="Foundations · primitives · screens" />
          <PageCard href="/effects" kicker="Motion · haptics · celebrations" />
        </div>

        <div className="section-head">
          <h2>Read</h2>
        </div>
        <div className="doclist">
          {GROUPS.map((g) => (
            <section key={g}>
              <h3>{g}</h3>
              {DOCS.filter((d) => d.group === g && d.blurb).map((d) => (
                <Link key={d.slug} href={`/docs/${d.slug}`}><b>{d.title}</b><span>{d.blurb}</span></Link>
              ))}
            </section>
          ))}
        </div>
      </main>
    </>
  );
}
