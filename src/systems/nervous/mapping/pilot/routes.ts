/**
 * Drawn-nerve pilot (M24, QUESTIONS 204): the routes of three nerves the source lacks.
 * These paths are ours, not the source's: waypoints (glTF millimetres, left = +x) read off
 * the structures each nerve is described against, then relaxed clear of them by `route.ts`.
 */
export type P = [number, number, number];
export type Route = { id: string; radiusMm: number; why: string; splines: P[][] };

const flip = (s: P[]): P[] => s.map(([x, y, z]) => [-x, y, z]);

// C3–C5: the ends of the source's own anterior spinal roots; the trunk crosses the front of the scalenus anterior.
const phrenicNeck: P[] = [[13, 1504, -16], [26, 1494, -5], [34, 1480, 2], [36, 1464, 7], [34, 1446, 9]];
const fromC3: P[] = [[25, 1514, -7], [28, 1503, -5], [34, 1480, 2]];
const fromC5: P[] = [[24, 1484, -13], [36, 1474, -3], [36, 1464, 7]];
// With the inferior gluteal artery, 3 mm medial to it, below the piriformis, then into the gluteus maximus.
const gluteal: P[][] = [
  [[21, 932, -38], [27, 922, -24], [32, 910, -21], [37, 901, -27], [42, 892, -39], [46, 884, -54], [52, 868, -66], [60, 846, -72], [70, 822, -74]],
  [[46, 884, -54], [58, 886, -66], [74, 890, -68], [92, 888, -62]],
  [[52, 868, -66], [68, 866, -72], [86, 856, -68], [104, 842, -58]],
  [[46, 884, -54], [44, 892, -68], [46, 906, -80], [52, 922, -84]],
];

export const ROUTES: Route[] = [
  {
    id: "phrenic_nerve_left",
    radiusMm: 0.5,
    why: "C3–C5 roots; front of the scalenus anterior; between the subclavian vein and artery; left of the aortic arch; in front of the lung root; over the left side of the heart; the diaphragm",
    splines: [
      [...phrenicNeck, [29, 1428, 7], [25, 1415, 7], [22, 1400, 8], [30, 1384, 14], [34, 1362, 16], [48, 1340, 22], [66, 1322, 32], [80, 1300, 36], [87, 1276, 36], [84, 1252, 36], [79, 1236, 36]],
      fromC3,
      fromC5,
    ],
  },
  {
    id: "phrenic_nerve_right",
    radiusMm: 0.5,
    why: "as the left to the root of the neck; then right of the brachiocephalic vein, superior vena cava and right atrium, in front of the lung root; the diaphragm beside the inferior vena cava",
    splines: [
      [...flip(phrenicNeck), [-31, 1428, 7], [-31, 1415, 5], [-32, 1400, 12], [-31, 1380, 18], [-32, 1360, 18], [-36, 1335, 20], [-41, 1305, 22], [-41, 1282, 20], [-39, 1266, 19], [-37, 1252, 18]],
      flip(fromC3),
      flip(fromC5),
    ],
  },
  {
    id: "recurrent_laryngeal_nerve_left",
    radiusMm: 0.4,
    why: "from the vagus under the aortic arch, round it, then up the groove between trachea and oesophagus to the larynx",
    splines: [[[14, 1363, 2], [14, 1360, -6], [8, 1362, -15], [7, 1376, -19], [9, 1392, -13], [12, 1410, -7], [12, 1430, -3], [12, 1450, -1], [11, 1462, -3], [10, 1467, 0]]],
  },
  {
    id: "recurrent_laryngeal_nerve_right",
    radiusMm: 0.4,
    why: "from the vagus in front of the right subclavian artery, under and behind it, then up beside the trachea to the larynx",
    splines: [[[-17, 1436, 1], [-23, 1425, 7], [-26, 1416, 10], [-25, 1408, 4], [-21, 1412, -5], [-16, 1424, -6], [-13, 1438, -3], [-12, 1452, -2], [-11, 1462, -3], [-10, 1467, 0]]],
  },
  { id: "inferior_gluteal_nerve_left", radiusMm: 0.5, why: "from the sacral plexus below the piriformis with the inferior gluteal artery, fanning into the deep surface of the gluteus maximus", splines: gluteal },
  { id: "inferior_gluteal_nerve_right", radiusMm: 0.5, why: "the left one mirrored: the structures round it are symmetrical in the source", splines: gluteal.map(flip) },
];
