// docs/ADDING-A-SYSTEM.md (M15 CJ): every repo path in backticks must be a
// tracked file or a folder holding one, so the step-by-step can't point at a
// file that has moved or been deleted. Tracked, not merely on disk: a git-ignored
// folder (`.cache/`) exists in a working container but not in a fresh checkout
// (it passed locally and failed the M15 deploy).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const repo = join(import.meta.dirname, "..");
const DOCS = ["docs/ADDING-A-SYSTEM.md"];

const tracked: readonly string[] = execFileSync("git", ["ls-files", "-z"], { cwd: repo, encoding: "utf8" }).split("\0").filter(Boolean);
/** A tracked file, or a folder (with or without its trailing slash) that holds one. */
const isTracked = (p: string): boolean => {
  const dir = p.endsWith("/") ? p : `${p}/`;
  return tracked.some((f) => f === p || f.startsWith(dir));
};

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

describe("isTracked", () => {
  it("accepts tracked files and folders, rejects git-ignored and missing ones", () => {
    expect(isTracked("docs/ADDING-A-SYSTEM.md")).toBe(true);
    expect(isTracked("tests/fixtures/systems/demo/widgets/content/")).toBe(true);
    expect(isTracked("tests/fixtures/systems/demo")).toBe(true);
    expect(isTracked(".cache/")).toBe(false);
    expect(isTracked("docs/NOT-A-FILE.md")).toBe(false);
  });
});

describe.each(DOCS)("%s", (doc) => {
  const paths = docPaths(readFileSync(join(repo, doc), "utf8"));

  it("names repo paths at all (the extractor still reads it)", () => {
    expect(paths.length).toBeGreaterThan(20);
  });

  it("every backticked path is tracked by git", () => {
    expect(paths.filter((p) => !isTracked(p))).toEqual([]);
  });
});
