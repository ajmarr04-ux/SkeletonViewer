// M18 DD: the section state (SPEC-organs.md §8, M18 plan decisions 1–5): the
// pure model, the URL, the keys, the announcements, the bounds from the region
// index, and the setters (URL replaced, never pushed; Back keeps the section).

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cycleSection,
  flipSection,
  formatSection,
  keptBy,
  parseSection,
  sectionAnnouncement,
  sectionPlane,
  sectionValueText,
  stepSection,
  withMode,
  type Section,
  type SectionBounds,
} from "../src/state/section";
import { parseUrlState, serialiseUrlState } from "../src/state/url";
import { keyAction } from "../src/camera/input";
import { composeAnnouncement, type AnnounceDeps, type AnnounceState } from "../src/content/announce";
import { regionBounds, regionList } from "../src/regions/index";
import { DEFAULT_MODES } from "../src/systems/registry";

const BOX: SectionBounds = { min: [-0.3, 0, -0.2], max: [0.3, 1.8, 0.2] };
const s = (mode: Section["mode"], at = 0.5, flip = false, dir?: Section["dir"]): Section => (dir ? { mode, at, flip, dir } : { mode, at, flip });
const close = (a: readonly number[], b: readonly number[]) => a.forEach((x, i) => expect(x).toBeCloseTo(b[i]!, 9));

describe("the plane (decision 3)", () => {
  it("transverse: 0 at the top, the part above removed", () => {
    const p = sectionPlane(s("t", 0.25), BOX);
    close(p.normal, [0, -1, 0]);
    // 25 % down from 1.8 over 1.8 m: y = 1.35.
    expect(keptBy(p, [0, 1.34, 0])).toBe(true);
    expect(keptBy(p, [0, 1.36, 0])).toBe(false);
    expect(keptBy(p, [0, 1.35, 0])).toBe(true);
  });
  it("flip removes the other side, the plane stays where it is", () => {
    const p = sectionPlane(s("t", 0.25, true), BOX);
    expect(keptBy(p, [0, 1.36, 0])).toBe(true);
    expect(keptBy(p, [0, 1.34, 0])).toBe(false);
  });
  it("sagittal: 0 at the patient's right (−X), the right removed", () => {
    const p = sectionPlane(s("s", 0.5), BOX);
    expect(keptBy(p, [0.01, 1, 0])).toBe(true); // the patient's left
    expect(keptBy(p, [-0.01, 1, 0])).toBe(false);
  });
  it("coronal: 0 at the front (+Z), the front removed", () => {
    const p = sectionPlane(s("c", 0.5), BOX);
    expect(keptBy(p, [0, 1, -0.01])).toBe(true);
    expect(keptBy(p, [0, 1, 0.01])).toBe(false);
  });
  it("0 and 1 keep or remove everything", () => {
    for (const mode of ["t", "s", "c"] as const) {
      const corners = [BOX.min, BOX.max, [BOX.min[0], BOX.max[1], BOX.min[2]]];
      for (const c of corners) {
        expect(keptBy(sectionPlane(s(mode, 0), BOX), c)).toBe(true);
        // At 1 only the far end's face is kept.
        expect(keptBy(sectionPlane(s(mode, 1, true), BOX), c)).toBe(true);
      }
      expect(keptBy(sectionPlane(s(mode, 1), BOX), [0, 0.9, 0])).toBe(false);
    }
  });
  it("Match view: along the camera's direction, the side nearest the camera removed", () => {
    // Camera in front, looking at −Z: the same as coronal.
    const a = sectionPlane(s("v", 0.3, false, [0, 0, -1]), BOX);
    const b = sectionPlane(s("c", 0.3), BOX);
    close(a.normal, b.normal);
    expect(a.constant).toBeCloseTo(b.constant, 9);
    // An oblique view: the box's corners project from the nearest to the furthest.
    const d: [number, number, number] = [Math.SQRT1_2, 0, -Math.SQRT1_2];
    const near = sectionPlane(s("v", 0, false, d), BOX);
    const far = sectionPlane(s("v", 1, false, d), BOX);
    expect(keptBy(near, [-0.3, 1, 0.2])).toBe(true); // the nearest corner, on the plane
    expect(keptBy(far, [-0.3, 1, 0.2])).toBe(false);
    expect(keptBy(far, [0.3, 1, -0.2])).toBe(true); // the furthest corner
  });
});

describe("modes and steps (decision 4)", () => {
  it("C cycles Off → transverse → sagittal → coronal → Match view → Off, keeping position and flip", () => {
    const seen: (string | null)[] = [];
    let cur: Section | null = null;
    for (let i = 0; i < 6; i++) {
      cur = cycleSection(cur, [0, -1, 0]);
      seen.push(cur?.mode ?? null);
    }
    expect(seen).toEqual(["t", "s", "c", "v", null, "t"]);
    expect(cycleSection(s("t", 0.3, true))).toEqual(s("s", 0.3, true));
    expect(cycleSection(s("c", 0.3))).toEqual(s("v", 0.3, false, [0, 0, -1]));
    expect(cycleSection(null)).toEqual(s("t", 0.5));
  });
  it("Match view normalises the camera's direction", () => {
    close(withMode(null, "v", [0, 0, -5]).dir!, [0, 0, -1]);
    expect(withMode(null, "v", [0, 0, 0]).dir).toEqual([0, 0, -1]); // no direction: the front view's
  });
  it("steps clamp to 0–1 and keep 3 decimals; flip toggles", () => {
    expect(stepSection(s("t", 0.5), 0.02).at).toBe(0.52);
    expect(stepSection(s("t", 0.99), 0.1).at).toBe(1);
    expect(stepSection(s("t", 0.01), -0.02).at).toBe(0);
    expect(stepSection(s("t", 0.1), 0.02 + 0.01).at).toBe(0.13);
    expect(flipSection(flipSection(s("c", 0.4)))).toEqual(s("c", 0.4));
  });
  it("the keys", () => {
    const k = (key: string, shiftKey = false) => keyAction({ key, shiftKey });
    expect(k("c")).toEqual({ kind: "section", op: "cycle" });
    expect(k("C", true)).toEqual({ kind: "section", op: "flip" });
    expect(k(",")).toEqual({ kind: "section", op: "step", by: -0.02 });
    expect(k(".")).toEqual({ kind: "section", op: "step", by: 0.02 });
    expect(k("<", true)).toEqual({ kind: "section", op: "step", by: -0.1 });
    expect(k(">", true)).toEqual({ kind: "section", op: "step", by: 0.1 });
    expect(k(",", true)).toEqual({ kind: "section", op: "step", by: -0.1 });
    expect(keyAction({ key: "c", shiftKey: false, ctrlKey: true })).toBeNull();
  });
});

describe("the URL (decision 2)", () => {
  it("round-trips every mode", () => {
    for (const x of [s("t", 0.42), s("s", 0), s("c", 1, true), s("v", 0.3, false, [0, 0, -1]), s("v", 0.123, true, [0.707, 0, -0.707])]) {
      expect(parseSection(formatSection(x))).toEqual(x);
    }
    expect(formatSection(s("t", 0.42))).toBe("t:0.42");
    expect(formatSection(s("c", 0.5, true))).toBe("c:0.5:f");
    expect(formatSection(s("v", 0.3, true, [0, 0, -1]))).toBe("v:0.3:f:0,0,-1");
  });
  it("drops malformed values", () => {
    for (const bad of ["", "x:0.5", "t", "t:", "t:1.5", "t:-0.1", "t:abc", "t:0.5:g", "t:0.5:f:f", "t:0.5:0,0,1", "v:0.5", "v:0.5:0,0,0", "v:0.5:1,2", "v:0.5:f:a,b,c"]) {
      expect(parseSection(bad), bad).toBeNull();
    }
    // A direction is normalised on parse.
    expect(parseSection("v:0.5:0,0,-2")).toEqual(s("v", 0.5, false, [0, 0, -1]));
  });
  it("goes after reg; cutlock=0 only with a section and a region", () => {
    const st = parseUrlState("?sel=femur_left&reg=thorax&cut=c:0.5&cutlock=0&cam=0,1,2,0,1,0");
    expect(st.cut).toEqual(s("c", 0.5));
    expect(st.cutLock).toBe(false);
    expect(serialiseUrlState(st, "")).toBe("?sel=femur_left&reg=thorax&cut=c:0.5&cutlock=0&cam=0,1,2,0,1,0");
    expect(serialiseUrlState({ ...st, reg: null }, "")).toBe("?sel=femur_left&cut=c:0.5&cam=0,1,2,0,1,0");
    expect(serialiseUrlState({ ...st, cut: null }, "")).toBe("?sel=femur_left&reg=thorax&cam=0,1,2,0,1,0");
    expect(parseUrlState("?cut=t:0.5").cutLock).toBe(true);
    expect(parseUrlState("?cut=nonsense").cut).toBeNull();
    expect(serialiseUrlState({}, "?debug&cut=nonsense")).toBe("?debug");
    // Every URL without `cut=` is written as before.
    expect(serialiseUrlState({}, "?sel=femur_left&tier=1&ghost=0")).toBe("?sel=femur_left&tier=1&ghost=0");
  });
});

describe("announcements (decision 5)", () => {
  const off = { section: null, lock: true };
  const on = (x: Section, lock = true) => ({ section: x, lock });
  it("says the mode, the position and its end", () => {
    expect(sectionAnnouncement(off, on(s("t", 0.42)))).toBe("Section: transverse, 42 % from the top.");
    expect(sectionAnnouncement(on(s("t")), on(s("s", 0.5)))).toBe("Section: sagittal, 50 % from the right.");
    expect(sectionAnnouncement(on(s("t")), on(s("c", 0.08)))).toBe("Section: coronal, 8 % from the front.");
    expect(sectionAnnouncement(on(s("c")), on(s("v", 0.5, false, [0, 0, -1])))).toBe("Section: match view, 50 % from the near side.");
    expect(sectionAnnouncement(on(s("t", 0.5)), on(s("t", 0.52)))).toBe("Section: transverse, 52 % from the top.");
    expect(sectionAnnouncement(on(s("t", 0.5)), on(s("t", 0.5, true)))).toBe("Section flipped: transverse, 50 % from the top.");
    expect(sectionAnnouncement(on(s("t")), off)).toBe("Section off.");
    expect(sectionAnnouncement(on(s("t")), on(s("t"), false))).toBe("Section through the whole body: transverse, 50 % from the top.");
    expect(sectionAnnouncement(on(s("t"), false), on(s("t")))).toBe("Section through the region: transverse, 50 % from the top.");
    expect(sectionAnnouncement(on(s("t")), on(s("t")))).toBeNull();
    expect(sectionAnnouncement(off, off)).toBeNull();
    expect(sectionValueText(s("s", 0.333))).toBe("33 % from the right");
  });
  it("is folded into the one message per action", () => {
    const base: AnnounceState = { sel: null, tier: 0, grp: null, reg: null, antagonists: false, layers: DEFAULT_MODES, depths: {}, load: {} };
    const deps: AnnounceDeps = { isolation: () => "", antagonists: () => 0, peeled: () => ({}) };
    expect(composeAnnouncement(base, { ...base, section: s("t", 0.42) }, null, deps, new Set())).toBe("Section: transverse, 42 % from the top.");
    expect(composeAnnouncement(base, base, null, deps, new Set())).toBeNull();
    // Part of opening the page: nothing said.
    expect(composeAnnouncement(base, { ...base, section: s("t") }, null, deps, new Set(), true)).toBeNull();
  });
});

describe("bounds from the region index", () => {
  it("every region has a box; a coarse region's holds its fine regions'; the body's holds them all", () => {
    const body = regionBounds(null)!;
    expect(body).toBeDefined();
    for (const r of regionList()) {
      const b = regionBounds(r.key)!;
      expect(b, r.key).toBeDefined();
      for (let k = 0; k < 3; k++) {
        expect(b.min[k]!).toBeLessThan(b.max[k]!);
        expect(b.min[k]!).toBeGreaterThanOrEqual(body.min[k]! - 1e-9);
        expect(b.max[k]!).toBeLessThanOrEqual(body.max[k]! + 1e-9);
      }
      if (r.coarse !== null) {
        const c = regionBounds(r.coarse)!;
        for (let k = 0; k < 3; k++) {
          expect(r.key, `${r.key} in ${r.coarse}`).toBeTruthy();
          expect(b.min[k]!).toBeGreaterThanOrEqual(c.min[k]! - 1e-9);
          expect(b.max[k]!).toBeLessThanOrEqual(c.max[k]! + 1e-9);
        }
      }
    }
    // The body runs from the feet to above the head (metres, +Y up).
    expect(body.min[1]).toBeLessThan(0.05);
    expect(body.max[1]).toBeGreaterThan(1.6);
    // The thorax lies within it, above the pelvis.
    expect(regionBounds("thorax")!.min[1]).toBeGreaterThan(regionBounds("pelvis_perineum")!.min[1]);
  });
});

// ---------------------------------------------------------------- the setters (decision 1)

type Win = { location: { pathname: string; search: string; hash: string; href: string }; history: { state: unknown; length: number; pushes: number; replaceState: (st: unknown, t: string, u: string) => void; pushState: (st: unknown, t: string, u: string) => void; back: () => void }; addEventListener: () => void; removeEventListener: () => void; localStorage: Storage };

function fakeWindow(search: string): Win {
  const loc = { pathname: "/", search, hash: "", href: `http://localhost/${search}` };
  const go = (u: string) => {
    const url = new URL(u, "http://localhost/");
    loc.search = url.search;
    loc.href = url.href;
  };
  const store = new Map<string, string>();
  return {
    location: loc,
    history: {
      state: null,
      length: 1,
      pushes: 0,
      replaceState(st, _t, u) {
        this.state = st;
        go(u);
      },
      pushState(st, _t, u) {
        this.state = st;
        this.length++;
        this.pushes++;
        go(u);
      },
      back() {},
    },
    addEventListener() {},
    removeEventListener() {},
    localStorage: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k), clear: () => store.clear(), key: () => null, length: 0 },
  };
}

describe("the setters: store and URL, never history", () => {
  let win: Win;
  beforeEach(() => {
    win = fakeWindow("?sel=femur_left");
    vi.stubGlobal("window", win);
  });
  afterEach(async () => {
    const { useViewer } = await import("../src/state/store");
    useViewer.getState().setSection(null, true);
    vi.unstubAllGlobals();
  });

  it("C, steps, flip and Off write cut= with replaceState", async () => {
    const { useViewer } = await import("../src/state/store");
    const sel = await import("../src/state/selection");
    sel.cycleSectionMode();
    expect(useViewer.getState().section).toEqual(s("t", 0.5));
    expect(win.location.search).toBe("?sel=femur_left&cut=t:0.5");
    sel.stepSectionBy(0.02);
    sel.flipSectionSide();
    expect(win.location.search).toBe("?sel=femur_left&cut=t:0.52:f");
    sel.setSectionAt(0.333);
    expect(useViewer.getState().section!.at).toBe(0.333);
    sel.chooseSectionMode("c");
    expect(win.location.search).toBe("?sel=femur_left&cut=c:0.333:f");
    sel.chooseSectionMode(null);
    expect(win.location.search).toBe("?sel=femur_left");
    // Off: steps and flips do nothing.
    sel.stepSectionBy(0.1);
    sel.flipSectionSide();
    expect(useViewer.getState().section).toBeNull();
    expect(win.history.pushes).toBe(0);
  });

  it("Match view takes the camera's direction", async () => {
    const { useViewer } = await import("../src/state/store");
    const sel = await import("../src/state/selection");
    useViewer.getState().setCamera({ position: [1, 1, 0], target: [0, 1, 0] });
    sel.chooseSectionMode("v");
    expect(useViewer.getState().section).toEqual(s("v", 0.5, false, [-1, 0, 0]));
    expect(win.location.search).toContain("cut=v:0.5:-1,0,0");
  });

  it("the plane runs through the region while locked, else the body", async () => {
    const { useViewer } = await import("../src/state/store");
    const sel = await import("../src/state/selection");
    sel.setSection(s("t", 0));
    const st = { ...useViewer.getState(), reg: "thorax" };
    const top = (p: ReturnType<typeof sel.sectionPlaneOf>) => p!.constant; // y of the plane, as normal is −Y
    expect(top(sel.sectionPlaneOf(st))).toBeCloseTo(regionBounds("thorax")!.max[1], 9);
    expect(top(sel.sectionPlaneOf({ ...st, sectionLock: false }))).toBeCloseTo(regionBounds(null)!.max[1], 9);
    expect(top(sel.sectionPlaneOf({ ...st, reg: null }))).toBeCloseTo(regionBounds(null)!.max[1], 9);
    expect(sel.sectionPlaneOf({ ...st, section: null })).toBeNull();
    sel.setSectionLock(false);
    expect(win.location.search).toBe("?sel=femur_left&cut=t:0"); // no region: the lock isn't written
  });

  it("Back keeps the section and brings the entry's cut= up to date", async () => {
    const { useViewer } = await import("../src/state/store");
    const sel = await import("../src/state/selection");
    useViewer.getState().setIsolation({ sel: "femur_left", tier: 0, grp: null, reg: null });
    sel.setSection(s("c", 0.4));
    // An older entry (as Back would show it), without the section.
    win.location.search = "?sel=femur_left&tier=1";
    sel.onPopState();
    expect(useViewer.getState().section).toEqual(s("c", 0.4));
    expect(win.location.search).toContain("cut=c:0.4");
    expect(win.history.pushes).toBe(0);
  });

  it("a link opens with its section", async () => {
    const { useViewer } = await import("../src/state/store");
    const sel = await import("../src/state/selection");
    win.location.search = "?reg=thorax&cut=c:0.5&cutlock=0";
    sel.initSelectionFromUrl();
    expect(useViewer.getState().section).toEqual(s("c", 0.5));
    expect(useViewer.getState().sectionLock).toBe(false);
  });
});
