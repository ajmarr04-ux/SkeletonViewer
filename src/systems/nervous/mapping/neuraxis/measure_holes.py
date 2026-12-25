"""Every open edge of the brain, cord, eye and ear, and their meshes for the nesting measurement (M26 FE, SPEC-nervous.md §6.2).

    .cache/venv/bin/python -I src/systems/nervous/mapping/neuraxis/measure_holes.py   (from the repo root, about 20 s)

Each ID of assets/mapping/neuraxis-to-id.json is put together by the build's own steps (scripts/blender/repair_lib.py, the settings in
src/systems/nervous/neuraxis/build.json) (joins, `mirror:` sources, vertices merged),
any single sheet left hanging inside it on the midline comes off, then its boundary loops are listed: edges, length, the longest way across, centre, and how flat the loop is. Read-only on the
source; writes .cache/neuraxis-shots/geometry.json (glTF metres; per ID the points `p`, the triangles `i` and the triangles
`c` that would close every loop, wound outwards; `raw`, the source's own surface where it differs) and .cache/neuraxis-shots/holes.json, which nesting.ts turns into the committed files.
"""
import json
import sys

import bpy
import bmesh
import numpy as np

sys.path.insert(0, __file__.rsplit("/", 1)[0])
import trial_join as tj  # noqa: E402  (its own run is guarded)
from trial_join import REPAIRS, ROOT, pl  # noqa: E402
from repair_lib import across, close, close_recessed, inner_sheets, joined, loops_of, settle_winding, side_free, trim_sleeves  # noqa: E402

mapping = json.loads((ROOT / "assets/mapping/neuraxis-to-id.json").read_text())
bpy.ops.wm.open_mainfile(filepath=str(ROOT / ".cache/z-anatomy/Z-Anatomy/Startup.blend"))
names = sorted({s.removeprefix("mirror:") for l in mapping["map"].values() for s in l})
geo = pl.extract_open({n: [n] for n in names})


def source(s):
    if not s.startswith("mirror:"):
        return geo[s]
    co, faces = geo[s.removeprefix("mirror:")]
    return co * np.array([-1.0, 1.0, 1.0]), [f[::-1] for f in faces]


meshes, holes, walls, winding, sleeves = {}, {}, {}, {}, {}
for id_, sources in mapping["map"].items():
    bm, _ = joined([source(s) for s in sources], mapping["joins"].get(id_), REPAIRS["joinCut"], 1e-6)
    raw = tj.dump(bm)
    wall = inner_sheets(bm, REPAIRS["innerSheets"])
    if wall:
        before = len(loops_of(bm))
        walls[id_] = {"faces": len(wall), "mm2": round(sum(f.calc_area() for f in wall) * 1e6, 1),
                      "offMidlineMm": round(max(abs(v.co.x) for f in wall for v in f.verts) * 1000, 2), "loopsBefore": before}
        bmesh.ops.delete(bm, geom=wall, context="FACES")
        walls[id_]["loopsAfter"] = len(loops_of(bm))
    if side_free(id_) in REPAIRS["trimSleeves"]:
        bm, sleeves = trim_sleeves(bm)
    rows, recess = [], REPAIRS["recess"].get(side_free(id_))
    loops = loops_of(bm)
    openings = len(bm.faces)
    for lp in loops:
        vs = np.array([v.co for v in dict.fromkeys(v for e in lp for v in e.verts)])
        c = vs.mean(0)
        flat = np.linalg.svd(vs - c, compute_uv=False)
        rows.append({"edges": len(lp), "mm": round(sum(e.calc_length() for e in lp) * 1000, 2), "across": round(float(np.linalg.norm(vs.max(0) - vs.min(0))) * 1000, 2),
                     "at": [round(float(x) * 1000, 1) for x in (c[0], c[2], -c[1])], "offPlane": round(float(flat[-1] / np.sqrt(len(vs))) * 1000, 3) if len(vs) > 2 else 0})
    for lp, row in zip(loops, rows):
        lp = [e for e in lp if e.is_valid and e.is_boundary]
        wide = across(lp) > 0.001
        row["close"] = close_recessed(bm, lp, recess) if recess and wide else close(bm, lp)
    bm.faces.index_update()
    # Winding, judged on the closed surface: the section's caps are the back faces, so a wrong one shows as a gap.
    bad, inwards = settle_winding(bm)
    if bad or inwards:
        winding[id_] = {"mixedEdges": bad, "inwards": inwards}
    bm.verts.index_update()
    pts = [(round(v.co.x, 6), round(v.co.z, 6), round(-v.co.y, 6)) for v in bm.verts]
    tri = [(t[0].face.index >= openings, [l.vert.index for l in t]) for t in bm.calc_loop_triangles()]
    meshes[id_] = {"p": [x for p in pts for x in p], "i": [k for new, t in tri if not new for k in t], "c": [k for new, t in tri if new for k in t], "raw": raw if rows or wall or bad or inwards else None}
    if rows:
        holes[id_] = sorted(rows, key=lambda r: -r["mm"])
    bm.free()
dest = ROOT / ".cache/neuraxis-shots"
dest.mkdir(parents=True, exist_ok=True)
(dest / "geometry.json").write_text(json.dumps(meshes))
(dest / "holes.json").write_text(json.dumps({"walls": walls, "winding": winding, "sleeves": sleeves, "holes": holes}))
print(f"# {len(walls)} with inner sheets, {len(winding)} wound inwards or both ways")
print(f"# {len(meshes)} structures, {len(holes)} with open edges, {sum(len(h) for h in holes.values())} loops")
