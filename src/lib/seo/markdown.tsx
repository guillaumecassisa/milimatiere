import Link from "next/link";
import type { ReactNode } from "react";

// Rendu Markdown minimal et sûr (aucun HTML brut accepté) pour les contenus validés.
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|\*([^*]+)\*/g;
  let last = 0, m: RegExpExecArray | null, i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) out.push(<strong key={`${key}b${i++}`}>{m[1]}</strong>);
    else if (m[2]) {
      const href = m[3];
      if (href.startsWith("/")) out.push(<Link key={`${key}l${i++}`} href={href} className="font-semibold text-orange underline-offset-2 hover:underline">{m[2]}</Link>);
      else if (/^https:\/\//.test(href)) out.push(<a key={`${key}l${i++}`} href={href} rel="noopener nofollow" target="_blank" className="text-orange underline">{m[2]}</a>);
      else out.push(m[2]);
    } else if (m[4]) out.push(<em key={`${key}e${i++}`}>{m[4]}</em>);
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ source }: { source: string }) {
  const blocks: ReactNode[] = [];
  const lines = source.replace(/\r/g, "").split("\n");
  let list: { ordered: boolean; items: string[] } | null = null;
  let para: string[] = [];
  let table: string[][] | null = null;
  const flush = () => {
    const k = `k${blocks.length}`;
    if (para.length) blocks.push(<p key={k + "p"} className="my-4 leading-relaxed text-black/80">{inline(para.join(" "), k)}</p>);
    if (list) {
      const L = list.ordered ? "ol" : "ul";
      blocks.push(<L key={k + "l"} className={`my-4 space-y-1.5 pl-6 text-black/80 ${list.ordered ? "list-decimal" : "list-disc"}`}>{list.items.map((it, j) => <li key={j}>{inline(it, k + j)}</li>)}</L>);
    }
    if (table) {
      const [head, ...rows] = table;
      blocks.push(
        <div key={k + "t"} className="my-6 overflow-x-auto rounded-xl border border-black/10 bg-white">
          <table className="w-full text-sm"><thead className="bg-sand text-left"><tr>{head.map((h, j) => <th key={j} className="p-3">{inline(h, k + "h" + j)}</th>)}</tr></thead>
            <tbody>{rows.map((r, j) => <tr key={j} className="border-t border-black/5">{r.map((c, n) => <td key={n} className="p-3">{inline(c, k + j + n)}</td>)}</tr>)}</tbody></table>
        </div>,
      );
    }
    para = []; list = null; table = null;
  };
  for (const raw of lines) {
    const l = raw.trimEnd();
    if (!l.trim()) { flush(); continue; }
    const h = l.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      flush();
      const k = `h${blocks.length}`;
      if (h[1].length === 2) blocks.push(<h2 key={k} className="mt-10 text-2xl font-bold sm:text-3xl">{inline(h[2], k)}</h2>);
      else blocks.push(<h3 key={k} className="mt-7 text-xl font-bold">{inline(h[2], k)}</h3>);
      continue;
    }
    if (/^\|.*\|$/.test(l)) {
      if (para.length || list) flush();
      if (/^\|[\s:-|]+\|$/.test(l)) continue;
      table ??= [];
      table.push(l.slice(1, -1).split("|").map((c) => c.trim()));
      continue;
    }
    const li = l.match(/^\s*(?:[-*]|(\d+)\.)\s+(.*)$/);
    if (li) {
      if (para.length || table) flush();
      const ordered = !!li[1];
      if (list && list.ordered !== ordered) flush();
      list ??= { ordered, items: [] };
      list.items.push(li[2]);
      continue;
    }
    if (list || table) flush();
    para.push(l.replace(/^#\s+/, ""));
  }
  flush();
  return <div>{blocks}</div>;
}
