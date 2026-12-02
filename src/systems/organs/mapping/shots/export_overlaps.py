"""M16 CN: export the whole-versus-part pairs for the report-back screenshots.

    .cache/venv/bin/python -I src/systems/organs/mapping/shots/export_overlaps.py \
        .cache/z-anatomy/Z-Anatomy/Startup.blend .cache/organ-shots/overlaps.glb

Takes the objects of `audit_organs.py`'s `PAIRS` (the whole `Liver` and its 8
segments, `Stomach` and `Mucosa of stomach`), each as its evaluated mesh in
world space (`pipeline_lib.extract_open`: modifiers applied, winding flipped
on negative scale), recalculates the normals outward, and writes one glTF
(+Y up) with one node per source object, named as in the source. Nothing is
decimated or cleaned beyond the normals, so the pictures show the geometry the
CL numbers were measured on. Read-only on the `.blend`; the output is
measure-only (`.cache/`, git-ignored). `shots.ts` renders it.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", "..", ".."))
sys.path.insert(0, os.path.join(REPO, "scripts", "blender"))
sys.path.insert(0, os.path.dirname(HERE))

import bpy  # noqa: E402  (before bmesh)
import bmesh  # noqa: E402
import pipeline_lib as pl  # noqa: E402
from audit_organs import PAIRS  # noqa: E402


def main():
    blend, out = sys.argv[1:3]
    names = [n for p in PAIRS for n in p["whole"] + p["parts"]]
    bpy.ops.wm.open_mainfile(filepath=os.path.abspath(blend))
    geo = pl.extract_open({n: [n] for n in names})
    for n in names:  # free the names, so the new objects keep them
        bpy.data.objects[n].name = n + " (source)"
        if n in bpy.data.meshes:
            bpy.data.meshes[n].name = n + " (source)"
    scene = bpy.data.scenes.new("shots")
    bpy.context.window.scene = scene
    objs = {}
    for name, (co, faces) in geo.items():
        me = bpy.data.meshes.new(name)
        me.from_pydata(co.tolist(), [], faces)
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        obj = bpy.data.objects.new(name, me)
        scene.collection.objects.link(obj)
        objs[name] = obj
        pl.log(f"{name}: {len(me.polygons)} faces")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    pl.export_glb(objs, os.path.abspath(out))
    pl.log(f"wrote {out}")


if __name__ == "__main__":
    main()
