import Link from "next/link";

const LINKS = [
  { href: "/system", label: "Design system" },
  { href: "/effects", label: "Effects" },
  { href: "/docs", label: "Docs" },
];

/** Top bar for the React pages. The reference pages keep their own toolbars and link back here. */
export function SiteBar({ current }: { current?: string }) {
  return (
    <header className="sitebar">
      <Link href="/" className="wordmark" aria-label="Ledge home">
        {/* eslint-disable-next-line @next/next/no-img-element -- copied asset, sized here */}
        <img src="/ledge/logo.png" alt="" width={30} height={30} />
        Ledge
      </Link>
      <nav aria-label="Site">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} aria-current={current === l.href ? "page" : undefined}>{l.label}</a>
        ))}
      </nav>
    </header>
  );
}
