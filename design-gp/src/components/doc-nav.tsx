import Link from "next/link";
import { DOCS, GROUPS } from "@/lib/docs";

export function DocNav({ current }: { current?: string }) {
  return (
    <nav className="docnav" aria-label="Docs">
      {GROUPS.map((g) => (
        <div key={g}>
          <h4>{g}</h4>
          {DOCS.filter((d) => d.group === g).map((d) => (
            <Link key={d.slug} href={`/docs/${d.slug}`} aria-current={current === d.slug ? "page" : undefined}>{d.title}</Link>
          ))}
        </div>
      ))}
      <h4>Pages</h4>
      <a href="/system">Design system</a>
      <a href="/effects">Effects</a>
    </nav>
  );
}
