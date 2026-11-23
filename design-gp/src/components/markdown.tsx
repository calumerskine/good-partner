import Link from "next/link";
import type { ComponentProps } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { routeFor } from "@/lib/routes.mjs";

/** Renders one doc. File names written in it (`../handover.md`, `effects.html`) link to their pages. */
export function Markdown({ source, from }: { source: string; from: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeSlug]}
      components={{
        a: ({ href = "", children }) => {
          const to = routeFor(from, href);
          if (to) return <Link href={to}>{children}</Link>;
          const external = /^https?:/.test(href);
          return <a href={href} {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>{children}</a>;
        },
        code: ({ className, children, ...rest }: ComponentProps<"code">) => {
          const text = typeof children === "string" ? children : null;
          const to = !className && text && !text.includes("\n") && /\.(md|html)(#.*)?$|\/$/.test(text) ? routeFor(from, text) : null;
          const code = <code className={className} {...rest}>{children}</code>;
          return to ? <Link className="code-link" href={to}>{code}</Link> : code;
        },
        table: ({ children }) => <div className="table-wrap"><table>{children}</table></div>,
      }}
    >
      {source}
    </ReactMarkdown>
  );
}
