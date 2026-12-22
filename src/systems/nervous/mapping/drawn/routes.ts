/**
 * The 21 nerves the source lacks that we draw ourselves (M24, QUESTIONS 204; the user's go-ahead, 2026-12-22).
 * These courses are ours, not the source's: waypoints (glTF millimetres, left = +x) placed from the
 * textbook course against the source's own structures, then relaxed clear of them by `route.ts`.
 * `left` is mirrored for the right side unless `right` is given (where the anatomy differs by side).
 */
export type P = [number, number, number];
export type Route = {
  /** The ID without its side. */
  id: string;
  radiusMm: number;
  why: string;
  left: P[][];
  right?: P[][];
  /** Structures the nerve goes into: its target, or what it pierces. */
  enters: RegExp;
  /**
   * A named stretch that already lies inside a longer source nerve, drawn as a thicker length along it
   * (the source draws the posterior cord as a length of its own in the same way): not relaxed.
   */
  along?: true;
  /** Tapered to this share of the radius at both ends (the ganglion). */
  taper?: number;
};

export const flip = (s: P[]): P[] => s.map(([x, y, z]) => [-x, y, z]);

// C3 to C5: the ends of the source's anterior roots; the trunk crosses the front of the scalenus anterior.
const phrenicNeck: P[] = [[13, 1504, -16], [26, 1494, -5], [34, 1480, 2], [36, 1464, 7], [34, 1446, 9]];
const fromC3: P[] = [[25, 1514, -7], [28, 1503, -5], [34, 1480, 2]];
const fromC5: P[] = [[24, 1484, -13], [36, 1474, -3], [36, 1464, 7]];

/**
 * The posterior rami, C3 to L2: the end of the source's root (`anterior_roots_of_spinal_nerves_left`), the fork,
 * and the lateral and medial branches' ends, placed in the gap between the vertebrae's processes at each level.
 */
const RAMI: [P, P, P, P][] = [
  [[14, 1518, -18], [17, 1506, -39], [27, 1495, -50], [9, 1495, -51]],
  [[13, 1504, -16], [16, 1495, -37], [26, 1484, -48], [8, 1484, -49]],
  [[13, 1490, -16], [16, 1487, -37], [26, 1476, -48], [8, 1476, -49]],
  [[17, 1473, -17], [20, 1473, -38], [30, 1462, -49], [12, 1462, -50]],
  [[16, 1458, -23], [31, 1446, -32], [47, 1435, -40], [26, 1426, -41]],
  [[14, 1448, -29], [17, 1445, -50], [27, 1434, -61], [9, 1434, -62]],
  [[14, 1435, -35], [32, 1423, -44], [45, 1415, -55], [24, 1415, -56]],
  [[14, 1416, -44], [23, 1404, -53], [30, 1393, -64], [21, 1393, -65]],
  [[14, 1397, -55], [32, 1400, -64], [39, 1389, -78], [24, 1392, -76]],
  [[12, 1374, -63], [30, 1374, -72], [40, 1363, -83], [22, 1363, -84]],
  [[14, 1348, -69], [29, 1345, -78], [39, 1337, -89], [21, 1334, -90]],
  [[14, 1321, -72], [26, 1318, -81], [36, 1307, -92], [18, 1307, -93]],
  [[14, 1290, -73], [32, 1287, -82], [42, 1276, -93], [24, 1276, -94]],
  [[13, 1260, -68], [25, 1257, -77], [35, 1246, -88], [17, 1246, -89]],
  [[12, 1232, -64], [27, 1229, -73], [37, 1218, -84], [19, 1218, -85]],
  [[15, 1200, -58], [27, 1197, -67], [37, 1186, -78], [19, 1186, -79]],
  [[13, 1169, -50], [22, 1166, -71], [32, 1155, -82], [14, 1155, -83]],
  [[14, 1132, -38], [23, 1129, -47], [36, 1122, -62], [15, 1118, -59]],
  [[12, 1101, -29], [21, 1098, -50], [28, 1087, -64], [13, 1087, -62]],
  [[14, 1068, -24], [23, 1065, -33], [36, 1051, -41], [21, 1063, -51]],
];
/** The branch leaves the fork along the ramus, then turns to its end. */
const bend = (root: P, fork: P, end: P): P[] => [fork, fork.map((c, i) => c + 0.4 * (end[i]! - c) + 0.12 * (c - root[i]!)) as P, end];
const posteriorRami: P[][] = RAMI.flatMap(([root, fork, lateral, medial]) => [[root, fork], bend(root, fork, lateral), bend(root, fork, medial)]);

const BACK = /multifidus|longissimus|iliocostalis|semispinalis|spinalis|rotatores|splenius|intertransvers|interspinal|levator(es)?_|costarum|rhomboid|trapezius|latissimus|serratus_posterior|scalenus|longus/;

export const ROUTES: Route[] = [
  // --- cervical plexus
  {
    id: "phrenic_nerve",
    radiusMm: 0.5,
    why: "C3 to C5 roots; front of the scalenus anterior; behind the subclavian vein; left of the aortic arch, or right of the superior vena cava; in front of the lung root; over the side of the heart; the diaphragm",
    enters: /^diaphragm/,
    left: [
      [...phrenicNeck, [29, 1428, 7], [25, 1415, 7], [22, 1400, 8], [30, 1384, 14], [34, 1362, 16], [48, 1340, 22], [66, 1322, 32], [79, 1300, 36], [84, 1278, 39], [82, 1263, 43], [79, 1254, 47], [74, 1244, 52], [70, 1238, 50]],
      fromC3,
      fromC5,
    ],
    right: [
      [...flip(phrenicNeck), [-31, 1428, 7], [-31, 1415, 5], [-32, 1400, 12], [-31, 1380, 18], [-32, 1360, 18], [-36, 1335, 20], [-41, 1305, 22], [-41, 1282, 20], [-39, 1266, 19], [-37, 1253, 18]],
      flip(fromC3),
      flip(fromC5),
    ],
  },
  {
    id: "lesser_occipital_nerve",
    radiusMm: 0.4,
    why: "C2 root; round the posterior border of the sternocleidomastoid, up along it to the scalp behind the ear",
    enters: /splenius|levator_scapulae|semispinalis|longissimus|scalenus|occipitofrontalis/,
    left: [
      [[25, 1527, -24], [36, 1520, -22], [47, 1522, -24], [56, 1536, -30], [62, 1556, -40], [64, 1576, -50], [63, 1596, -58], [60, 1616, -66]],
      [[64, 1576, -50], [68, 1588, -44], [70, 1602, -40]],
    ],
  },
  {
    id: "great_auricular_nerve",
    radiusMm: 0.5,
    why: "C3 root; round the middle of the sternocleidomastoid's posterior border, up over the muscle beside the external jugular vein to the parotid gland and the ear",
    enters: /parotid|splenius|levator_scapulae|scalenus|platysma/,
    left: [
      [[25, 1514, -7], [36, 1506, -14], [48, 1504, -13], [54, 1513, -4], [57, 1528, 3], [61, 1544, 9], [65, 1558, 14]],
      [[57, 1528, 3], [63, 1544, -2], [67, 1560, -8], [69, 1574, -12]],
    ],
  },
  {
    id: "ansa_cervicalis",
    radiusMm: 0.35,
    why: "upper root from the hypoglossal nerve down the front of the carotid sheath; lower root from C2 and C3 round the internal jugular vein; the loop's branches to the infrahyoid muscles",
    enters: /omohyoid|sternohyoid|sternothyroid/,
    left: [
      [[27, 1537, 14], [30, 1524, 13], [29, 1506, 14], [24, 1490, 16], [23, 1478, 18], [23, 1466, 15], [25, 1454, 9], [32, 1459, 8], [35, 1470, 6], [33, 1484, 3], [30, 1500, -3], [25, 1514, -7]],
      [[23, 1466, 15], [21, 1472, 20], [18, 1478, 24]],
      [[25, 1454, 9], [21, 1450, 14], [17, 1446, 19]],
      [[25, 1454, 9], [22, 1440, 13], [18, 1428, 20]],
    ],
  },
  // --- posterior rami
  {
    id: "greater_occipital_nerve",
    radiusMm: 0.6,
    why: "C2 posterior root; under the obliquus inferior capitis, up through the semispinalis capitis and trapezius to the back of the scalp, medial to the occipital artery",
    enters: /spinalis|trapezius|splenius|rectus_posterior|multifidus|longissimus|occipitofrontalis/,
    left: [
      [[12, 1530, -30], [19, 1524, -34], [23, 1518, -42], [20, 1522, -53], [18, 1538, -64], [21, 1556, -76], [25, 1574, -88], [30, 1594, -98], [35, 1616, -104], [38, 1638, -101], [40, 1658, -94]],
      [[35, 1616, -104], [28, 1632, -106], [24, 1650, -102]],
    ],
  },
  {
    id: "suboccipital_nerve",
    radiusMm: 0.35,
    why: "C1, between the occipital bone and the atlas's posterior arch, into the suboccipital triangle and its muscles",
    enters: /obliquus_(inferior|superior)_capitis|rectus_posterior|semispinalis/,
    left: [
      [[4, 1551, -22], [12, 1552, -28], [20, 1551, -34], [25, 1548, -42]],
      [[25, 1548, -42], [31, 1551, -45], [36, 1555, -46]],
      [[25, 1548, -42], [24, 1546, -48], [23, 1547, -52]],
      [[25, 1548, -42], [25, 1540, -40], [24, 1532, -39]],
    ],
  },
  { id: "posterior_rami_of_spinal_nerves", radiusMm: 0.4, why: "from each drawn spinal root, C3 to L2, back past the joints of the vertebrae, forking into a medial and a lateral branch in the deep back muscles", enters: BACK, left: posteriorRami },
  // --- vagus
  {
    id: "superior_laryngeal_nerve",
    radiusMm: 0.4,
    why: "from the vagus, down medial to the carotid arteries; the internal branch between hyoid bone and thyroid cartilage into the larynx, the external branch down to the cricothyroid",
    enters: /cricothyroid|thyrohyoid|constrictor|laryngopharynx/,
    left: [
      [[26, 1545, 0], [25, 1530, 5], [23, 1514, 7], [21, 1502, 9], [18, 1495, 16], [14, 1493, 22]],
      [[23, 1514, 7], [22, 1500, 5], [20, 1488, 8], [18, 1478, 9], [12, 1469, 12]],
    ],
  },
  {
    id: "recurrent_laryngeal_nerve",
    radiusMm: 0.4,
    why: "from the vagus, on the left under the aortic arch, on the right under the subclavian artery, then up between trachea and oesophagus to the larynx",
    enters: /crico|laryn|pharyn|thyro/,
    left: [[[14, 1363, 2], [14, 1360, -6], [8, 1362, -15], [7, 1376, -19], [9, 1392, -13], [12, 1410, -7], [12, 1430, -3], [12, 1450, -1], [11, 1462, -3], [10, 1467, 0]]],
    right: [[[-17, 1436, 1], [-23, 1425, 7], [-26, 1416, 10], [-25, 1408, 4], [-21, 1412, -5], [-16, 1424, -6], [-13, 1438, -3], [-12, 1452, -2], [-11, 1462, -3], [-10, 1467, 0]]],
  },
  // --- trigeminal
  {
    id: "mandibular_nerve",
    radiusMm: 0.7,
    why: "the length of the source's trigeminal curve from the ganglion, through the foramen ovale, to where its two divisions start",
    enters: /./,
    along: true,
    left: [[[12.4, 1598.2, 4], [14.7, 1594.9, 7.5], [16.5, 1592.4, 10.1], [18.3, 1589.4, 12], [20.2, 1586, 13.1], [21.8, 1582.4, 13.6], [22.6, 1578.6, 14.4], [22.9, 1576.9, 15]]],
  },
  {
    id: "trigeminal_ganglion",
    radiusMm: 1.7,
    why: "a crescent where the source's trigeminal root meets its three divisions, at the tip of the petrous temporal bone",
    enters: /./,
    along: true,
    taper: 0.45,
    left: [[[8.4, 1602.4, 4.2], [10, 1601, 2.6], [11.2, 1599.7, 2.2], [12.8, 1597.8, 2.6], [14.4, 1595.6, 4.2]]],
  },
  // --- brachial plexus
  {
    id: "lateral_cord_of_brachial_plexus",
    radiusMm: 1.1,
    why: "from the anterior divisions of the upper and middle trunks to the median nerve, in front of the posterior cord",
    enters: /./,
    along: true,
    left: [[[110.4, 1399, -14], [113.5, 1393, -14.5], [118, 1386.5, -15.5], [123.5, 1381, -17], [129.7, 1376.2, -18.2]]],
  },
  {
    id: "medial_cord_of_brachial_plexus",
    radiusMm: 1.1,
    why: "the first length of the source's ulnar curve, from the anterior division of the lower trunk to where the medial antebrachial cutaneous nerve leaves",
    enters: /./,
    along: true,
    left: [[[100.9, 1399.1, -10.1], [106.4, 1393.6, -8.2], [111.8, 1387.7, -7.4], [117.2, 1381.8, -7], [122.5, 1375.8, -6.9], [127.9, 1370, -6.9]]],
  },
  // --- trunk
  {
    id: "subcostal_nerve",
    radiusMm: 0.5,
    why: "T12 root; along the lower border of the twelfth rib, then round the abdominal wall below the last intercostal nerve",
    enters: /obliqu|transversus|rectus_abdominis|pyramidalis|quadratus_lumborum|diaphragm|psoas|intercostal|serratus_posterior|latissimus|iliocostalis|longissimus|costarum/,
    left: [[[14, 1132, -38], [28, 1120, -50], [44, 1106, -60], [62, 1088, -58], [78, 1068, -48], [92, 1052, -34], [106, 1034, -14], [112, 1016, 10], [110, 1000, 36], [98, 985, 58], [80, 972, 72], [58, 961, 79], [36, 953, 81], [16, 948, 82]]],
  },
  {
    id: "greater_splanchnic_nerve",
    radiusMm: 0.45,
    why: "from the sympathetic trunk at T5 to T9, down the sides of the vertebral bodies and through the diaphragm to the coeliac trunk",
    enters: /^diaphragm/,
    left: [
      [[16, 1344, -55], [18, 1326, -55], [18, 1306, -55], [18, 1286, -54], [18, 1262, -51], [19, 1238, -44], [19, 1214, -36], [23, 1192, -14], [22, 1174, 2], [18, 1160, 15], [14, 1152, 21]],
      [[17, 1313, -59], [18, 1300, -57], [18, 1286, -54]],
      [[18, 1281, -61], [19, 1272, -57], [18, 1262, -51]],
      [[19, 1250, -61], [20, 1244, -54], [19, 1238, -44]],
    ],
    // Right: behind the inferior vena cava, between it and the aorta.
    right: [
      [[-16, 1344, -55], [-18, 1326, -55], [-18, 1306, -55], [-18, 1286, -54], [-18, 1262, -51], [-18, 1238, -45], [-17, 1214, -37], [-18, 1192, -22], [-13, 1174, -5], [-6, 1160, 6], [-1, 1153, 14]],
      flip([[17, 1313, -59], [18, 1300, -57], [18, 1286, -54]]),
      flip([[18, 1281, -61], [19, 1272, -57], [18, 1262, -51]]),
      flip([[19, 1250, -61], [19, 1244, -54], [18, 1238, -45]]),
    ],
  },
  {
    id: "lesser_splanchnic_nerve",
    radiusMm: 0.35,
    why: "from the sympathetic trunk at T10 and T11, through the diaphragm beside the greater, to the side of the aorta at the renal arteries",
    enters: /^diaphragm|psoas/,
    left: [
      [[19, 1203, -52], [22, 1194, -44], [25, 1182, -32], [26, 1168, -16], [24, 1154, -2], [21, 1141, 8]],
      [[21, 1172, -46], [24, 1174, -38], [26, 1168, -16]],
    ],
  },
  // --- sacral plexus
  {
    id: "inferior_gluteal_nerve",
    radiusMm: 0.5,
    why: "from the sacral plexus below the piriformis with the inferior gluteal artery, fanning over the deep surface of the gluteus maximus",
    enters: /^gluteus_maximus/,
    left: [
      [[21, 932, -38], [27, 922, -24], [32, 910, -21], [37, 901, -27], [42, 892, -39], [46, 884, -54], [52, 868, -66], [60, 846, -72], [70, 822, -74]],
      [[46, 884, -54], [58, 886, -66], [74, 890, -68], [92, 888, -62]],
      [[52, 868, -66], [68, 866, -72], [86, 856, -68], [104, 842, -58]],
      [[46, 884, -54], [44, 892, -68], [46, 906, -80], [52, 922, -84]],
    ],
  },
  {
    id: "nerve_to_obturator_internus",
    radiusMm: 0.45,
    why: "from the sacral plexus below the piriformis, round the ischial spine lateral to the internal pudendal artery, into the obturator internus",
    enters: /^obturator_internus|gemellus/,
    left: [[[21, 932, -38], [30, 916, -30], [37, 903, -31], [43, 892, -42], [48, 879, -54], [50, 866, -61], [48, 856, -60], [44, 848, -52]]],
  },
  {
    id: "nerve_to_levator_ani",
    radiusMm: 0.35,
    why: "from the fourth sacral nerve, forward over the pelvic surface of the coccygeus and the levator ani",
    enters: /coccygeus|pubo_analis/,
    left: [
      [[13, 890, -82], [21, 881, -68], [29, 871, -56], [34, 860, -46], [37, 853, -30], [37, 850, -14], [32, 843, -5]],
      [[34, 860, -46], [31, 852, -50], [28, 845, -49]],
    ],
  },
  {
    id: "inferior_rectal_nerve",
    radiusMm: 0.4,
    why: "from the pudendal nerve, medially across the fat beside the anal canal to the external anal sphincter",
    enters: /^external_anal_sphincter/,
    left: [
      [[28, 854.8, -68.2], [25, 842, -72], [19, 829, -71], [12, 817, -64]],
      [[19, 829, -71], [15, 818, -56], [11, 809, -51]],
    ],
  },
  {
    id: "perineal_nerve",
    radiusMm: 0.45,
    why: "from the pudendal nerve, forward below the pelvic floor to the perineum",
    enters: /^external_anal_sphincter/,
    left: [
      [[25.6, 834.1, -56.8], [21, 822, -46], [17, 812, -34], [13, 805, -20], [10, 803, -4], [8, 805, 10]],
      [[17, 812, -34], [10, 806, -30], [5, 804, -24]],
    ],
  },
];

/** Every drawn nerve with its side. */
export const SIDED = ROUTES.flatMap((r) => [
  { ...r, id: `${r.id}_left`, splines: r.left },
  { ...r, id: `${r.id}_right`, splines: r.right ?? r.left.map(flip) },
]);
