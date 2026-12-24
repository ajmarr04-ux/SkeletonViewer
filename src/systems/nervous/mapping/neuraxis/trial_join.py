"""Trial join of the brainstem halves (M26 FD, SPEC-nervous.md §3), and the meshes for its pictures.

    .cache/venv/bin/python -I src/systems/nervous/mapping/neuraxis/trial_join.py [--shots] [--sweep]   (from the repo root, about 20 s)

The source draws the midbrain, pons, medulla and optic chiasm as mirrored halves, each closed by its own wall at the
midline. `join_halves` cuts each half CUT_MM from the midline, which takes its wall off, and brings the
two cut rims together on the midline, each vertex onto its mirror image: nothing further out than CUT_MM moves. Measured,
per structure: the wall's area before and after, open and doubled edges, and the volume against the two halves'. Read-only on the source; writes
assets/audit/neuraxis-joins.json and .cache/neuraxis-shots/meshes.json (glTF metres).
"""
import json
import pathlib
import sys

import bpy
import bmesh

ROOT = pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "scripts/blender"))
import pipeline_lib as pl  # noqa: E402

CUT_MM = 0.2
FACING = 0.5
JOINS = ["Midbrain", "Pons", "Medulla oblongata", "Optic chiasm"]
PAIRED = ["Tentorium cerebelli", "Zonular fibres", "Lens", "Suspensory ligament of eyeball", "Sclera"]
# Exported as they are, for the pictures of the doubtful pieces (`--shots`).
PLAIN = [] if "--shots" not in sys.argv else ["Hypothalamus", "Hippocampal commissure", "Corpus callosum", "Septum pellucidum", "Septal nuclei", "Third ventricle", "Fourth ventricle", "Spinal dura", "Central canal", "Central canal'", *(f"{n}{s}" for n in PAIRED for s in (".l", ".r")), *(
    f"{n}.l" for n in ("Lentiform nucleus", "Putamen", "Globus pallidus", "Thalamus", "Caudate nucleus", "Cornea", "Retina", "Vitreous body", "Iris", "Vestibule", "Cochlea", "Tympanic membrane", "Auditory tube",
                       "Paracentral sulcus", "Paracentral gyrus and sulcus*", "Superior frontal sulcus", "Inferior frontal sulcus", "Middle frontal gyrus", "Superior frontal gyrus",
                       "Peduncle of flocculus", "Superior cerebellar peduncle", "Flocculus", "Fornix", "Stria terminalis", "Hippocampus", "Amygdaloid body", "Optic tract", "Lateral ventricle", "Choroid plexus",
                       "Lateral geniculate body", "Medial geniculate body", "Mamillary body", "Stria medullaris thalami", "Insula (Subcentral gyrus and ant. and post. sulci*)", "Circular sulcus of insula",
                       "Anterior chamber of eyeball", "Anterior segment of eyeball", "Posterior segment of eyeball", "White matter of telencephalon"))]
if PLAIN:  # the cortex patches, for the lobe pictures
    lobes = json.loads((ROOT / "assets/mapping/neuraxis-to-id.json").read_text())["policies"]["lobes"]
    PLAIN = sorted({*PLAIN, *(f"{n}.l" for n in lobes)})


def half(co, faces):
    bm = bmesh.new()
    vs = [bm.verts.new(c) for c in co.tolist()]
    for f in faces:
        bm.faces.new([vs[i] for i in f])
    bmesh.ops.remove_doubles(bm, verts=bm.verts[:], dist=1e-6)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context="VERTS")
    bm.normal_update()
    return bm


def inner_faces(bm):
    """Faces that lie on the midline and face across it: a wall."""
    tol = CUT_MM / 1000 + 1e-7
    return [f for f in bm.faces if abs(f.normal.x) >= FACING and all(abs(v.co.x) <= tol for v in f.verts)]


def join_halves(left, right, cut_mm):
    """Both halves' bmeshes -> one, with the figures of the join."""
    cut = cut_mm / 1000
    out = {"cutMm": cut_mm, "wallAreaCm2": sum(f.calc_area() for b in (left, right) for f in inner_faces(b)) * 1e4,
           "halvesVolumeCm3": sum(abs(pl.signed_volume(b)) for b in (left, right)) * 1e6}
    for bm, s in ((left, 1), (right, -1)):
        bmesh.ops.holes_fill(bm, edges=[e for e in bm.edges if e.is_boundary], sides=8)
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=1e-8, plane_co=(s * cut, 0, 0), plane_no=(s, 0, 0), clear_inner=True)
        for v in {v for g in r["geom_cut"] if g.is_valid for v in (g.verts if isinstance(g, bmesh.types.BMEdge) else [g])}:
            v.co.x = 0.0
    me = bpy.data.meshes.new("tmp")
    right.to_mesh(me)
    left.from_mesh(me)
    bmesh.ops.remove_doubles(left, verts=[v for v in left.verts if v.co.x == 0.0], dist=5e-6)
    out["openEdges"] = sum(e.is_boundary for e in left.edges)
    out["edgesWithMoreThanTwoFaces"] = sum(len(e.link_faces) > 2 for e in left.edges)
    out["inconsistentEdges"] = pl.inconsistent_edges(left)
    out["volumeCm3"] = pl.signed_volume(left) * 1e6
    left.normal_update()
    out["wallLeftCm2"] = sum(f.calc_area() for f in inner_faces(left)) * 1e4
    return left, {k: round(v, 4) if isinstance(v, float) else v for k, v in out.items()}


def dump(bm):
    bm.verts.index_update()
    tris = [[v.index for v in t] for t in (([l.vert for l in lt]) for lt in bm.calc_loop_triangles())]
    return {"p": [round(c, 6) for v in bm.verts for c in (v.co.x, v.co.z, -v.co.y)], "i": [i for t in tris for i in t]}


if __name__ == "__main__":
    bpy.ops.wm.open_mainfile(filepath=str(ROOT / ".cache/z-anatomy/Z-Anatomy/Startup.blend"))
    names = [f"{n}{s}" for n in JOINS for s in (".l", ".r")] + PLAIN
    geo = pl.extract_open({n: [n] for n in names})
    meshes, report = {}, {}
    for n in names:
        meshes[n] = dump(half(*geo[n]))
    for n in JOINS:
        bm, report[n] = join_halves(half(*geo[n + ".l"]), half(*geo[n + ".r"]), CUT_MM)
        meshes[n] = dump(bm)
        print("#", n, report[n])
        if "--sweep" in sys.argv:
            for c in (0.05, 0.1, 0.3, 0.5):
                print("# ", c, join_halves(half(*geo[n + ".l"]), half(*geo[n + ".r"]), c)[1])
    (ROOT / "assets/audit/neuraxis-joins.json").write_text(json.dumps({"cutMm": CUT_MM, "facing": FACING, "joins": report}, indent=1) + "\n")
    dest = ROOT / ".cache/neuraxis-shots/meshes.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(meshes))
