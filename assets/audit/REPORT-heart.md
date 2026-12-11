# The heart: report-back (M21 DY, SPEC-circulatory §4.3)

The heart is built from collection 5's 17 heart meshes (`Heart.g`): `npm run build-models -- --layer heart`, configured in `src/systems/cardiovascular/heart/build.json`. The mapping is DX's (`content/vessel-ids.json`, QUESTIONS 174). There are three pictures of the build as it ships (`public/models/heart-high.glb`): `npx tsx src/systems/cardiovascular/mapping/shots/shots.ts`, views in `views.ts`. The loop table comes from `npx tsx src/systems/cardiovascular/mapping/shots/loops.ts` → `assets/audit/heart/loops.json`.

**The gate is settled: the user chose to leave the open shells as they are** (QUESTIONS 182).

## What was built

| | Source | High | Low |
| --- | ---: | ---: | ---: |
| Triangles | 113,352 | 59,990 (target 60k) | 19,991 (target 20k) |
| File | | `heart-high.glb` 330 KB | `heart-low.glb` 127 KB |

- **17 meshes**, one node each: 4 chambers, 4 papillary muscles and 9 leaflets. The no-mesh parent `heart` is drawn as its parts.
- **Decimation:** the leaflets and papillary muscles are protected by `weights` on `partType`, a new rule in `build.json` (1.5 each). Weights of 3 and 2 starved the chambers: the left atrium kept 1,722 of 5,105 triangles. At 1.5, the chambers keep 41–48 % at high (the left atrium 2,448) and the leaflets 70–95 %. The non-coronary leaflet (316 at source) sits at the 300-triangle floor.
- **No holes filled:** `holeMaxEdges: 0`, a value the schema now allows. Filling is the decision below, so nothing was capped before the user sees it.
- **Normals:** the source's left and right ventricles are wound inward (negative signed volume). The build turned them outward. The other 15 parts were already outward.
- **AO:** a Cycles bake per object (32 samples, 2 cm).
- **Bounds:** every node is within 1e-4 m of the audit, so nothing moved. `check-models` passes.

## Pictures

- `assets/audit/heart/heart-front.png`: anterior view, in three panes: as the app draws it (one colour, `#d2603c`); chambers, papillary muscles and leaflets in their own colours; the open edges in yellow.
- `assets/audit/heart/heart-left.png`: the same three panes from the patient's left.
- `assets/audit/heart/heart-coronal.png`: three coronal cuts (20 mm in front of the centre, through it, and 20 mm behind), seen from the front, both sides of each surface drawn, open edges in yellow.
- `assets/audit/heart/heart-valves.png`: the leaflets alone by valve (tricuspid green, pulmonary pink, mitral yellow, aortic white), from above, from the front and from the left.
- `assets/audit/heart/heart-chambers-open.png` and `heart-chambers-open-back.png`: each chamber alone with its open edges, from front-above and from back-below.

What the pictures show:
- **The chambers are thick-walled shells,** each with an outer and an inner surface.
  - Each is open where it meets the next chamber: along the septa and the atrioventricular junction.
  - Each is also open at the valve orifices.
  - The coronal cuts show the walls with their inside visible. The section caps (M18) will close the cut faces in the app.
- **The leaflets are drawn as cusps and fans:**
  - the semilunar valves as three cups each;
  - the atrioventricular leaflets as fans of chordae down to the papillary muscles.

## Open-edge loops

The counts come from the build's cleanup step (`holesLeftOpen` in `assets/build/manifest-heart.json`, edges per loop at source). Each loop is measured on the high LOD:
- **span:** its widest extent;
- **nearest valve:** the distance to the centre of that valve's leaflets;
- **nearest vessel end:** the distance to the nearest end of a great vessel's curve.

The kind in the last column is my reading of the measurements and pictures. It is not a measurement.

| Part | Edges (source) | Edges (high) | Span | Nearest valve | Nearest vessel end | Kind |
| --- | ---: | ---: | ---: | --- | --- | --- |
| Left atrium | 90 | 77 | 75 mm | mitral 27 mm | aorta 29 mm | **Rim**: the wall's open edge towards the septum and the ventricle |
| Left atrium | 31 | 29 | 36 mm | mitral 20 mm | coronary sinus 25 mm | **Orifice**: mitral (atrial side) |
| Left ventricle | 218 | 181 | 90 mm | mitral 19 mm | coronary sinus 39 mm | **Rim**: the wall's open edge along the septum |
| Left ventricle | 68 | 68 | 34 mm | aortic 3 mm | ascending aorta 9 mm | **Orifice**: aortic |
| Left ventricle | 68 | 59 | 36 mm | mitral 20 mm | coronary sinus 24 mm | **Orifice**: mitral (ventricular side) |
| Left ventricle | 6 | 5 | 1.8 mm | aortic 14 mm | ascending aorta 14 mm | **Gap**: a pinhole, a mesh defect |
| Right atrium | 162 | 145 | 78 mm | tricuspid 11 mm | coronary sinus 23 mm | **Rim**: open towards the septum; it takes in the venae cavae's mouths (the tube's open top and bottom in the pictures) |
| Right atrium | 76 | 74 | 38 mm | tricuspid 16 mm | coronary sinus 17 mm | **Orifice**: tricuspid (atrial side) |
| Right ventricle | 264 | 241 | 101 mm | tricuspid 24 mm | coronary sinus 39 mm | **Rim**: open along the septum; it takes in the pulmonary outflow (the open top of the infundibulum) |
| Right ventricle | 70 | 59 | 39 mm | tricuspid 14 mm | coronary sinus 17 mm | **Orifice**: tricuspid (ventricular side) |
| Right semilunar leaflet of pulmonary valve | 7 | 7 | 0.8 mm | pulmonary 16 mm | | **Gap**: a pinhole, a mesh defect |

Every other part (4 papillary muscles, 8 leaflets) is closed.

Some loops have no vessel end near them:
- The pulmonary trunk is one of the source's 5 vessel meshes, not a curve, so it has no `ends`.
- The pulmonary veins' ends lie 20–40 mm from every loop: they stop short of the left atrium's wall.
- The coronary sinus is "nearest" to many loops only because it runs round the atrioventricular groove. No loop is its mouth.

In short:
- **5 orifice loops** (the mitral and tricuspid each seen from both sides, the aortic once). There is no separate pulmonary orifice loop: the right ventricle's rim takes it in.
- **4 rims,** one per chamber, each the wall's open edge 75–101 mm across.
- **2 pinholes** (6 and 7 edges, under 2 mm).

The rims are where the source modelled the chambers as separate shells that don't meet. No closed surface lies behind them to recover.

## The missing parts

Three parts have no mesh in the source. Each is a no-mesh ID (QUESTIONS 174), named in the source's own pattern:

| ID | Valve or chamber | What the pictures show |
| --- | --- | --- |
| `anterior_leaflet_of_left_atrioventricular_valve` | mitral | the mitral valve is its posterior leaflet alone (the yellow fan) |
| `anterior_leaflet_of_right_atrioventricular_valve` | tricuspid | the tricuspid has its inferior and septal leaflets (green) |
| `anterior_papillary_muscle_of_left_ventricle` | left ventricle | one papillary muscle in the left ventricle, the inferior one |

These parts have no mesh, so they get no regions (`assets/build/REPORT-regions.md`, "Not placed": these 3).

**The leaflet count.** The heart has 11 leaflets: tricuspid 3, pulmonary 3, mitral 2, aortic 3. The source has 9 and misses the 2 anterior atrioventricular ones. The spec says 10.

## Other findings

- **Regions** (`npm run regions`; QUESTIONS 181): the heart's parts fall in `pleural_cavity_left`, `thoracic_wall`, `mediastinum` and `pleural_cavity_right`, by the vertex-share rule.
  - Only the atria reach the mediastinum: the left 40 %, the right 21 %.
  - Five parts land in `thoracic_wall` alone, for example the right coronary leaflet and the inferior papillary muscle of the right ventricle.
  - The cavities' boxes were fitted around the lungs and airways, so they don't follow the pericardium.
  - The policy so far is overrides for bones and lymph structures only (QUESTIONS 161), so no override was added.
- **Colour** (QUESTIONS 180): the build uses `#d2603c`, with no dim. That is not the `#803020` chosen in DY; see that entry.

## Decision (the gate)

**The user chose option 1: everything stays open.** The options were (QUESTIONS 182):

1. **Leave them all open (default; the spec's "accept as they are").** The section caps close cut faces in the app. From outside, the rims show as the chambers' edges where they meet, as in `heart-front.png`.
2. **Cap the 2 pinholes only** (`holeMaxEdges: 8` in `build.json`, then rebuild). Under 2 mm, no anatomy is invented. Every orifice and rim stays open.
3. **Cap the orifices as well** (`holeMaxEdges` about 80). This closes the mitral, tricuspid and aortic openings and the left atrium's smaller loop with flat fills. The valves would then sit behind a membrane. Not recommended.

The rims (145–241 edges at high) can't be capped without inventing a septum.
