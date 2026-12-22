// The main chunk's size (SPEC-circulatory.md §2.4; M23 EPA): every script a
// built index.html names, gzipped. That is the entry and its modulepreloads:
// Vite's printed size of the entry alone leaves the preloaded chunks out,
// which is how M22 passed the ceiling unnoticed (M23 EP). Measured with the
// `gzip -9` command, as the ceiling and STATUS §12's series are: Node's zlib
// packs this chunk about 1.3 kB larger, and differs between Node versions.
import { execFileSync } from "node:child_process";

/** §2.4: M19's 504.7 kB + 15 kB. Compact what the chunk holds rather than raising it. */
export const MAIN_CHUNK_LIMIT = 519_700;

/** The local scripts the page loads at once: `<script src>` and `<link rel="modulepreload">`, as paths from the page (`base` removed). */
export function mainScripts(html: string, base = "/"): string[] {
  const attr = (tag: string, name: string) => new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1];
  const refs = [...html.matchAll(/<(?:script|link)\b[^>]*>/g)].flatMap(([tag]) => {
    const ref = tag.startsWith("<script") ? attr(tag, "src") : attr(tag, "rel") === "modulepreload" ? attr(tag, "href") : undefined;
    return ref === undefined ? [] : [ref];
  });
  return [...new Set(refs)].map((r) => (r.startsWith(base) ? r.slice(base.length) : r));
}

export const gzipSize = (data: Uint8Array): number => execFileSync("gzip", ["-9nc"], { input: data, maxBuffer: 1 << 28 }).length;

export type MainChunk = { files: { file: string; gzip: number }[]; total: number };

export function measureMainChunk(html: string, read: (file: string) => Uint8Array, base = "/"): MainChunk {
  const files = mainScripts(html, base).map((file) => ({ file, gzip: gzipSize(read(file)) }));
  if (files.length === 0) throw new Error("main chunk: index.html names no script");
  return { files, total: files.reduce((n, f) => n + f.gzip, 0) };
}
