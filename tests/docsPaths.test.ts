// docs/ADDING-A-SYSTEM.md (M15 CJ): every repo path in backticks must exist, so
// the step-by-step can't point at a file that has moved or been deleted.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..");
const DOCS = ["docs/ADDING-A-SYSTEM.md"];

/**
 * The backticked spans that are repo paths: they hold a slash, and no spaces
 * (commands), placeholders (`<id>`), globs (`**`), braces or URL scheme. A
 * trailing slash names a folder. A bare file name (`layer.ts`) names a role,
 * not a path, so it isn't checked.
 */
const docPaths = (markdown: string): string[] =>
  [...markdown.matchAll(/`([^`\n]+)`/g)]
    .map((m) => m[1]!)
    .filter((s) => !/[\s<>*{}]/.test(s) && !/^[a-z]+:\/\//.test(s))
    .filter((s) => s.includes("/"))
    .filter((s, i, all) => all.indexOf(s) === i);

describe("docPaths", () => {
  it("takes paths and folders, skips commands, placeholders, globs, URLs, bare file names and plain words", () => {
    const md = "`a/b.ts`, `c/`, `STATUS.md`, `npm run x -- --y`, `src/systems/<system>/edges.ts`, `src/systems/**`, `https://x.io/y`, `code`, `a/b.ts`";
    expect(docPaths(md)).toEqual(["a/b.ts", "c/"]);
  });
});

describe.each(DOCS)("%s", (doc) => {
  const paths = docPaths(readFileSync(join(repo, doc), "utf8"));

  it("names repo paths at all (the extractor still reads it)", () => {
    expect(paths.length).toBeGreaterThan(20);
  });

  it("every backticked path exists", () => {
    expect(paths.filter((p) => !existsSync(join(repo, p)))).toEqual([]);
  });
});
