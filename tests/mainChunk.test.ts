// M23 EPA: the main chunk's measure counts every script the page loads at once.
import { describe, expect, it } from "vitest";
import { gzipSize, mainScripts, measureMainChunk } from "../scripts/lib/main-chunk";

const HTML = `<head>
  <link rel="preload" href="/models/low.glb" as="fetch" crossorigin>
  <script type="module" crossorigin src="/assets/index-a.js"></script>
  <link rel="modulepreload" crossorigin href="/assets/registry-b.js">
  <link rel="stylesheet" href="/assets/index-c.css"></head>`;

describe("the main chunk's measure", () => {
  it("takes the entry and its modulepreloads, nothing else", () => {
    expect(mainScripts(HTML)).toEqual(["assets/index-a.js", "assets/registry-b.js"]);
    expect(mainScripts(HTML.replaceAll('"/', '"/Site/m1/'), "/Site/m1/")).toEqual(["assets/index-a.js", "assets/registry-b.js"]);
  });
  it("sums their gzipped sizes, and refuses a page without scripts", () => {
    const text: Record<string, string> = { "assets/index-a.js": "a".repeat(5000), "assets/registry-b.js": "let b=1;" };
    const size = (f: string) => gzipSize(Buffer.from(text[f]!));
    const m = measureMainChunk(HTML, (f) => Buffer.from(text[f]!));
    expect(m.total).toBe(size("assets/index-a.js") + size("assets/registry-b.js"));
    expect(() => measureMainChunk("<html></html>", () => Buffer.from(""))).toThrow(/no script/);
  });
});
