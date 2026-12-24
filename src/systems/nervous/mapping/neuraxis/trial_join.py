"""Trial join of the brainstem halves (M26 FD, SPEC-nervous.md §3), and the meshes for its pictures.

    .cache/venv/bin/python -I src/systems/nervous/mapping/neuraxis/trial_join.py [--shots] [--sweep]   (from the repo root, about 20 s)

The source draws the midbrain, pons, medulla and optic chiasm as mirrored halves, each closed by its own wall at the
midline. `join_halves` (scripts/blender/repair_lib.py, the build's own since FG) cuts each half CUT_MM from the midline, which takes its wall off, and brings the
two cut rims together on the midline, each vertex onto its mirror image: nothing further out than CUT_MM moves. Measured,
per structure: the wall's area before and after, open and doubled edges, and the volume against the two halves'. Read-only on the source; writes
assets/audit/neuraxis-joins.json and .cache/neuraxis-shots/meshes.json (glTF metres).
"""
import json
import pathlib
import sys

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "scripts/blender"))
import pipeline_lib as pl  # noqa: E402
from repair_lib import FACING, join_halves, mesh_of as half  # noqa: E402

REPAIRS = json.loads((ROOT / "src/systems/nervous/neuraxis/build.json").read_text())["repairs"]
CUT_MM = REPAIRS["joinCut"] * 1000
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
        bm, report[n] = join_halves(half(*geo[n + ".l"]), half(*geo[n + ".r"]), CUT_MM / 1000)
        meshes[n] = dump(bm)
        print("#", n, report[n])
        if "--sweep" in sys.argv:
            for c in (0.05, 0.1, 0.3, 0.5):
                print("# ", c, join_halves(half(*geo[n + ".l"]), half(*geo[n + ".r"]), c / 1000)[1])
    (ROOT / "assets/audit/neuraxis-joins.json").write_text(json.dumps({"cutMm": CUT_MM, "facing": FACING, "joins": report}, indent=1) + "\n")
    dest = ROOT / ".cache/neuraxis-shots/meshes.json"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(meshes))
