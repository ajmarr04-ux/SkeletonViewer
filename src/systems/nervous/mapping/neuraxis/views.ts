/**
 * The neuraxis mapping's pictures (M26 FD; glTF metres: the patient's left is +x, the face looks to +z).
 * `show`: source object (or, joined, the name without its side) → colour. `clip`: a plane [normal, constant]; the side it points to is kept.
 */
import mapping from "../../../../../assets/mapping/neuraxis-to-id.json" with { type: "json" };
import idRows from "../../../../../content/neuraxis-ids.json" with { type: "json" };

type V3 = [number, number, number];
export type Pane = { label: string; show: Record<string, string>; from: V3; clip?: [V3, number] };
export type Shot = { target: V3; size: number; panes: Pane[]; data?: "geometry" };

const ids = idRows as { id: string; kind: string; group: string[]; side: string; meshAvailable: boolean }[];
const pair = (n: string, l: string, r = l) => ({ [`${n}.l`]: l, [`${n}.r`]: r });
const A = "#d9b38c";
const B = "#c99a8a";
const C = "#d8c79a";
const HALVES = { ...pair("Midbrain", A), ...pair("Pons", B), ...pair("Medulla oblongata", C) };
const JOINED = { Midbrain: A, Pons: B, "Medulla oblongata": C };
const LOBE = { frontal: "#d2452c", parietal: "#d8b83a", temporal: "#4aa35a", occipital: "#3f7fd0", insular: "#b05cc0", limbic: "#e58fb0" };
const LOBES = { ...Object.fromEntries(Object.entries(mapping.policies.lobes).map(([n, l]) => [`${n}.l`, LOBE[l.lobe as keyof typeof LOBE]])), "White matter of telencephalon.l": "#8c8884" };
const FRONT: V3 = [0.25, 0.1, 1];
const BACK: V3 = [0.25, 0.25, -1];
const TOP: V3 = [0, 1, 0.001];
const below = (y: number): [V3, number] => [[0, -1, 0], y];

const asSource = (show: Record<string, string>) => Object.fromEntries(Object.entries(show).map(([id, c]) => [`${id}~source`, c]));
const rowsOf = (kind: string, group: string) => ids.filter((r) => r.kind === kind && r.group[0] === group && r.meshAvailable).map((r) => r.id);
// The cord's parts: grey matter in greys, the ascending tracts in blues, the descending in reds, the rest in greens.
const CORD_COLOUR = (id: string) =>
  /horn|intermediate_substance/.test(id) ? "#b9a7a0" : /nucleus|reticular/.test(id) ? "#8d6f8f" : /canal/.test(id) ? "#1f2f7a" : /spinothal|spinocereb|spinotectal|cuneate|gracile/.test(id) ? "#5f9fe0" : /proprius|posterolateral/.test(id) ? "#7fbf7a" : /white/.test(id) ? "#f0e6cc" : "#e0705a";
const CORD = Object.fromEntries(rowsOf("spinal_cord_part", "spinal_cord").map((id) => [id, CORD_COLOUR(id)]));
const HUES = ["#d2452c", "#d8b83a", "#4aa35a", "#3f7fd0", "#b05cc0", "#e58fb0", "#5fb8b8", "#c98a4a"];
const CEREBELLUM = Object.fromEntries(ids.filter((r) => r.group[0] === "cerebellum" && r.meshAvailable && r.side !== "right").map((r, i) => [r.id, HUES[i % HUES.length]!]));
const STEM = { midbrain: A, pons: B, medulla_oblongata: C, fourth_ventricle: "#1f2f7a", aqueduct_of_midbrain: "#1f2f7a" };
const DURA = { spinal_dura_mater: "#8a8f96" };
const BOTTOM: V3 = [0, -1, 0.001];
const above = (y: number): [V3, number] => [[0, 1, 0], -y];
const leftOf = (x: number): [V3, number] => [[1, 0, 0], -x];
const FROM_RIGHT: V3 = [-1, 0, 0.001];

export const SHOTS: Record<string, Shot> = {
  "join-whole": {
    target: [0, 1.578, -0.012],
    size: 0.09,
    panes: [
      { label: "Front: the source's halves", show: HALVES, from: FRONT },
      { label: "Front: joined", show: JOINED, from: FRONT },
      { label: "Back: the source's halves", show: HALVES, from: BACK },
      { label: "Back: joined", show: JOINED, from: BACK },
    ],
  },
  "join-cut-pons": {
    target: [0, 1.588, -0.008],
    size: 0.045,
    panes: [
      { label: "Pons cut across: the source's halves", show: HALVES, from: TOP, clip: below(1.588) },
      { label: "Pons cut across: joined", show: JOINED, from: TOP, clip: below(1.588) },
    ],
  },
  "join-cut-midbrain": {
    target: [0, 1.609, -0.008],
    size: 0.036,
    panes: [
      { label: "Midbrain cut across: the source's halves", show: HALVES, from: TOP, clip: below(1.609) },
      { label: "Midbrain cut across: joined", show: JOINED, from: TOP, clip: below(1.609) },
    ],
  },
  "join-cut-medulla": {
    target: [0, 1.57, -0.014],
    size: 0.03,
    panes: [
      { label: "Medulla cut across: the source's halves", show: HALVES, from: TOP, clip: below(1.57) },
      { label: "Medulla cut across: joined", show: JOINED, from: TOP, clip: below(1.57) },
    ],
  },
  "join-chiasm": {
    target: [0, 1.612, 0.014],
    size: 0.024,
    panes: [
      { label: "Optic chiasm: the source's halves", show: pair("Optic chiasm", C), from: [0, 1, 0.3] },
      { label: "Optic chiasm: joined", show: { "Optic chiasm": C }, from: [0, 1, 0.3] },
    ],
  },
  ear: {
    target: [0.038, 1.582, 0],
    size: 0.03,
    panes: [
      { label: "Left inner ear from the side: vestibule (blue), cochlea (yellow)", show: { "Vestibule.l": "#3f7fd0", "Cochlea.l": "#d8b83a" }, from: [1, 0.15, 0.1] },
      { label: "From above", show: { "Vestibule.l": "#3f7fd0", "Cochlea.l": "#d8b83a", "Tympanic membrane.l": "#c98a8a" }, from: TOP },
      { label: "From behind", show: { "Vestibule.l": "#3f7fd0", "Cochlea.l": "#d8b83a" }, from: [0, 0.1, -1] },
    ],
  },
  lobes: {
    target: [0.034, 1.642, -0.01],
    size: 0.2,
    panes: [
      { label: "Left side, outer face: frontal red, parietal yellow, temporal green, occipital blue; grey is bare white matter", show: LOBES, from: [1, 0.05, 0.05] },
      { label: "Inner face: limbic pink", show: LOBES, from: [-1, 0.05, 0.05] },
      { label: "From below: insular purple", show: LOBES, from: [0.1, -1, 0.1] },
    ],
  },
  frontal: {
    target: [0.03, 1.66, 0.02],
    size: 0.15,
    panes: [{ label: "'Paracentral sulcus' (red), 'Paracentral gyrus and sulcus*' (green), superior (blue) and inferior (yellow) frontal sulci", show: { "Paracentral sulcus.l": "#d2452c", "Paracentral gyrus and sulcus*.l": "#4aa35a", "Superior frontal sulcus.l": "#3f7fd0", "Inferior frontal sulcus.l": "#d8b83a", "Middle frontal gyrus.l": "#b0a8a0", "Superior frontal gyrus.l": "#8c8884" }, from: [1, 0.5, 0.5] }],
  },
  deep: {
    target: [0.012, 1.622, -0.004],
    size: 0.09,
    panes: [
      { label: "Fornix (red), its commissure (orange), stria terminalis (green), hippocampus (blue), amygdala (yellow)", show: { "Fornix.l": "#d2452c", "Hippocampal commissure": "#e08a3a", "Stria terminalis.l": "#4aa35a", "Hippocampus.l": "#3f7fd0", "Amygdaloid body.l": "#d8b83a", "Mamillary body.l": "#ffffff" }, from: [1, 0.4, 0.3] },
      { label: "Hypothalamus (red), third ventricle (blue), septal nuclei (yellow), septum (grey), chiasm (green), thalamus (tan)", show: { Hypothalamus: "#d2452c", "Third ventricle": "#3f7fd0", "Septal nuclei": "#d8b83a", "Septum pellucidum": "#a9a9a9", "Optic chiasm": "#4aa35a", "Thalamus.l": A }, from: [-1, 0.15, 0.1] },
      { label: "Peduncles: superior cerebellar (red), of flocculus (blue), flocculus (green), pons, fourth ventricle (yellow)", show: { "Superior cerebellar peduncle.l": "#d2452c", "Peduncle of flocculus.l": "#3f7fd0", "Flocculus.l": "#4aa35a", Pons: B, "Fourth ventricle": "#d8b83a" }, from: BACK },
    ],
  },
  dura: { target: [0, 1.4, -0.03], size: 0.3, panes: [{ label: "Spinal dura, neck and chest", show: { "Spinal dura": A }, from: BACK }] },
  tentorium: { target: [0, 1.6, -0.04], size: 0.13, panes: [{ label: "Tentorium: halves, from above", show: pair("Tentorium cerebelli", A, B), from: [0, 1, 0.3] }, { label: "From behind", show: pair("Tentorium cerebelli", A, B), from: [0, 0.3, -1] }] },
  lentiform: {
    target: [0.02, 1.632, 0.002],
    size: 0.08,
    panes: [
      { label: "Cut across: lentiform (red), putamen (blue), pallidus (green), thalamus (grey), caudate (yellow)", show: { "Lentiform nucleus.l": "#d2452c", "Putamen.l": "#3f7fd0", "Globus pallidus.l": "#4aa35a", "Thalamus.l": "#a9a9a9", "Caudate nucleus.l": "#d8b83a" }, from: TOP, clip: below(1.628) },
      { label: "Lentiform alone, from the left", show: { "Lentiform nucleus.l": "#d2452c" }, from: [1, 0.1, 0] },
      { label: "Putamen and pallidus, from the left", show: { "Putamen.l": "#3f7fd0", "Globus pallidus.l": "#4aa35a" }, from: [1, 0.1, 0] },
    ],
  },
  eye: {
    target: [0.031, 1.591, 0.065],
    size: 0.034,
    panes: [
      { label: "The tissues, cut", show: { "Sclera.l": "#e8e4dc", "Cornea.l": "#9cc7d8", "Retina.l": "#c0604a", "Vitreous body.l": "#b8d0d8", "Lens.l": "#e3d27a", "Iris.l": "#6a4a2c" }, from: [1, 0, 0.001], clip: [[-1, 0, 0], 0.031] },
      { label: "The three spaces, cut (chamber blue, anterior red, posterior green)", show: { "Sclera.l": "#e8e4dc", "Cornea.l": "#9cc7d8", "Anterior chamber of eyeball.l": "#3f7fd0", "Anterior segment of eyeball.l": "#d2452c", "Posterior segment of eyeball.l": "#4aa35a" }, from: [1, 0, 0.001], clip: [[-1, 0, 0], 0.031] },
    ],
  },
  "eye-more": {
    target: [0, 1.591, 0.065],
    size: 0.11,
    panes: [
      { label: "Zonular fibres: right has 97, left one", show: { ...pair("Zonular fibres", "#e3d27a"), ...pair("Lens", "#6f8f9f") }, from: [0, 0.2, 1] },
      { label: "Suspensory ligament (red) with the sclera", show: { ...pair("Suspensory ligament of eyeball", "#d2452c"), ...pair("Sclera", "#e8e4dc") }, from: [0, 0.3, 1] },
    ],
  },
  cord: {
    target: [0, 1.5405, -0.028],
    size: 0.02,
    panes: [
      { label: "Lower end of the medulla: Central canal' (red), Central canal (blue)", show: { "Central canal'": "#d2452c", "Central canal": "#3f7fd0", "Medulla oblongata.l": C }, from: [-1, 0, 0.001] },
    ],
  },
  "section-cord": {
    data: "geometry",
    target: [0, 1.5, -0.0255],
    size: 0.019,
    panes: [
      { label: "Cervical cord cut across, from above: as the source has it", show: asSource(CORD), from: TOP, clip: below(1.5) },
      { label: "Repaired", show: CORD, from: TOP, clip: below(1.5) },
      { label: "With the dura: as the source has it", show: asSource({ ...CORD, ...DURA }), from: TOP, clip: below(1.5) },
      { label: "With the dura: repaired", show: { ...CORD, ...DURA }, from: TOP, clip: below(1.5) },
    ],
  },
  "section-cord-below": {
    data: "geometry",
    target: [0, 1.5, -0.0255],
    size: 0.019,
    panes: [
      { label: "The part above the cut, from below: as the source has it", show: asSource(CORD), from: BOTTOM, clip: above(1.5) },
      { label: "Repaired", show: CORD, from: BOTTOM, clip: above(1.5) },
    ],
  },
  "cord-top": {
    data: "geometry",
    target: [0, 1.5445, -0.0285],
    size: 0.022,
    panes: [
      { label: "The cord's upper end, uncut: as the source has it", show: asSource(CORD), from: [0.3, 1, 0.6] },
      { label: "Repaired", show: CORD, from: [0.3, 1, 0.6] },
    ],
  },
  "section-cerebellum": {
    data: "geometry",
    target: [0.01, 1.587, -0.038],
    size: 0.095,
    panes: [
      { label: "Cerebellum cut 1 mm left of the midline: as the source has it", show: asSource({ ...CEREBELLUM, ...STEM }), from: FROM_RIGHT, clip: leftOf(0.001) },
      { label: "Repaired", show: { ...CEREBELLUM, ...STEM }, from: FROM_RIGHT, clip: leftOf(0.001) },
      { label: "Cut 20 mm left: as the source has it", show: asSource({ ...CEREBELLUM, ...STEM }), from: FROM_RIGHT, clip: leftOf(0.02) },
      { label: "Repaired", show: { ...CEREBELLUM, ...STEM }, from: FROM_RIGHT, clip: leftOf(0.02) },
    ],
  },
  "holes-cortex": {
    data: "geometry",
    target: [0.036, 1.6, 0.007],
    size: 0.06,
    panes: [
      { label: "Temporal pole and parahippocampal gyrus, from the midline: as the source has it", show: asSource({ temporal_pole_left: HUES[2]!, parahippocampal_gyrus_left: HUES[5]! }), from: [-1, 0.3, -0.4] },
      { label: "Repaired", show: { temporal_pole_left: HUES[2]!, parahippocampal_gyrus_left: HUES[5]! }, from: [-1, 0.3, -0.4] },
      { label: "Repaired, with their neighbours", show: { temporal_pole_left: HUES[2]!, parahippocampal_gyrus_left: HUES[5]!, amygdaloid_body_left: HUES[1]!, hippocampus_left: HUES[7]!, white_matter_of_cerebral_hemisphere_left: "#8c8884" }, from: [-1, 0.3, -0.4] },
    ],
  },
};
