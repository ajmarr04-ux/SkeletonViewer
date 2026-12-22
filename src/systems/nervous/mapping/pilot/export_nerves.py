"""Drawn-nerve pilot (M24, QUESTIONS 204): the source nerves' centrelines, for routing and pictures.

    .cache/venv/bin/python -I src/systems/nervous/mapping/pilot/export_nerves.py   (from the repo root, about 15 s)

Writes .cache/nerve-pilot/nerves.json: ID -> {r: bevel radius, s: centreline splines} in glTF metres. Read-only.
"""
import json
import pathlib
import sys

import bpy

ROOT = pathlib.Path(__file__).resolve().parents[5]
sys.path.insert(0, str(ROOT / "scripts/blender"))
import pipeline_lib as pl  # noqa: E402

bpy.ops.wm.open_mainfile(filepath=str(ROOT / ".cache/z-anatomy/Z-Anatomy/Startup.blend"))
rows = {o["name"]: o for o in json.loads((ROOT / "assets/audit/nervous.json").read_text())["objects"]}
out = {}
for id_, (name,) in json.loads((ROOT / "assets/mapping/nerve-to-id.json").read_text())["map"].items():
    obj = bpy.data.objects[name]
    if obj.type == "CURVE":
        out[id_] = {"r": rows[name]["radiusMm"] / 1000, "s": [[list(map(float, p)) for p in s] for s in pl.centreline(obj, 0.004)]}
dest = ROOT / ".cache/nerve-pilot/nerves.json"
dest.parent.mkdir(parents=True, exist_ok=True)
dest.write_text(json.dumps(out))
