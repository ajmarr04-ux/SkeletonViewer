// M18 DG (plan decision 13): the cross-section report's pure half, on
// synthetic manifests and on the fixture layer's (a generated layer, no
// cleanup records): generic, it names no layer.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderSectionsReport, sectionHoles, type SectionManifest } from "../scripts/lib/sections-report";

const obj = (tris: number) => ({ lods: { high: { tris } } });

describe("sectionHoles and the report", () => {
  const manifest: SectionManifest = {
    cleanup: {
      closed: { nonManifoldEdges: 0, boundaryEdges: 0, holesLeftOpen: [] },
      sheets: { nonManifoldEdges: 12, boundaryEdges: 0, holesLeftOpen: [] },
      open: { nonManifoldEdges: 40, boundaryEdges: 30, holesLeftOpen: [4, 26] },
    },
    objects: { closed: obj(100), sheets: obj(200), open: obj(300) },
  };
  const rows = sectionHoles([{ id: "things", label: "Things", manifest, name: (id) => `The ${id}`, holeMaxEdges: 16 }]);

  it("lists only structures with non-manifold edges, most first, with their open edges, holes and high-LOD triangles", () => {
    expect(rows).toEqual([
      {
        layer: "things",
        label: "Things",
        structures: 3,
        recorded: true,
        holeMaxEdges: 16,
        rows: [
          { id: "open", name: "The open", nonManifold: 40, open: 30, holes: [26, 4], highTris: 300 },
          { id: "sheets", name: "The sheets", nonManifold: 12, open: 0, holes: [], highTris: 200 },
        ],
      },
    ]);
  });

  it("renders the summary, a table per layer, and says when a layer is closed or unrecorded", () => {
    const fixture = JSON.parse(readFileSync("tests/fixtures/systems/demo/widgets/models/manifest.json", "utf8")) as SectionManifest;
    const closed: SectionManifest = { cleanup: { a: { nonManifoldEdges: 0 } }, objects: { a: obj(10) } };
    const text = renderSectionsReport([
      ...rows,
      ...sectionHoles([
        { id: "widgets", label: "Widgets", manifest: fixture, name: (id) => id },
        { id: "closed", label: "Closed", manifest: closed, name: (id) => id, holeMaxEdges: 0 },
      ]),
    ]);
    expect(text).toContain("**2** structures have non-manifold edges, **1** of them open edges.");
    expect(text).toContain("| The open | `open` | 40 | 30 | 26, 4 | 300 |");
    expect(text).toContain("| The sheets | `sheets` | 12 | 0 | none | 200 |");
    expect(text).toContain("| Widgets | 12 | no cleanup | not recorded | not recorded |");
    expect(text).toContain("| Things | 3 | 16 | 2 | 1 |");
    expect(text).toContain("| Closed | 1 | none (0) | 0 | 0 |");
    // The 4-edge hole is under the cap: the fill made no faces for it.
    expect(text).toMatch(/## Things\n\nThis layer's build fills holes of up to 16 edges, so a larger hole stays open\. One hole left open below has 16 edges or fewer: the fill made no faces for it \(`holes_fill`\)\.\n\n\| Structure/);
    expect(text).toMatch(/## Widgets\n\nIts manifest has no cleanup records/);
    expect(text).toMatch(/## Closed\n\nEvery mesh is closed/);
  });
});
