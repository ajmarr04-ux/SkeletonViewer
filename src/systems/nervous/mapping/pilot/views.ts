/** Drawn-nerve pilot: the pictures (glTF metres; the patient's left is +x, the body faces +z). */
export const NERVE = "#e8d27a";
export const NEW = "#3fb8ff";

export type Shot = { target: [number, number, number]; from: [number, number, number]; height: number; width: number; show: Record<string, [colour: string, opacity: number]> };

const ART = "#b40404";
const VEIN = "#2a66fc";
const MUSCLE = "#a5483f";
const each = (ids: string[], colour: string, opacity = 1) => Object.fromEntries(ids.map((id) => [id, [colour, opacity] as [string, number]]));
const both = (id: string) => [`${id}_left`, `${id}_right`];
const HEART = each(["left_atrium", "right_atrium", "left_ventricle", "right_ventricle"], "#d2603c");
const GREAT = each(["aortic_arch", "ascending_aorta", "brachiocephalic_trunk", "pulmonary_trunk", "bifurcation_of_pulmonary_trunk", ...both("subclavian_artery"), ...both("common_carotid_artery"), ...both("pulmonary_artery")], ART);
const VEINS = each(["superior_vena_cava", ...both("brachiocephalic_vein"), ...both("subclavian_vein")], VEIN);
const AIRWAY = each(["trachea"], "#c9d3d6");

export const SHOTS: Record<string, Shot> = {
  "phrenic-front": { target: [0, 1.365, 0], from: [0, 0.05, 1], height: 0.34, width: 0.28, show: { ...HEART, ...GREAT, ...VEINS, ...AIRWAY, ...each(both("scalenus_anterior"), MUSCLE), ...each(["diaphragm"], MUSCLE, 0.45) } },
  "phrenic-left": { target: [0.03, 1.365, 0.01], from: [1, 0.05, 0.45], height: 0.34, width: 0.28, show: { ...HEART, ...GREAT, ...VEINS, ...AIRWAY, ...each(both("scalenus_anterior"), MUSCLE), ...each(["diaphragm"], MUSCLE, 0.45) } },
  "recurrent-laryngeal-back": { target: [0, 1.415, 0], from: [0, 0.05, -1], height: 0.14, width: 0.12, show: { ...GREAT, ...AIRWAY, ...each(["thyroid_gland"], "#b8574a") } },
  "recurrent-laryngeal-left": { target: [0.01, 1.415, 0], from: [1, 0, -0.35], height: 0.14, width: 0.12, show: { ...GREAT, ...AIRWAY, ...each(["thyroid_gland"], "#b8574a") } },
  "inferior-gluteal-back": { target: [0.06, 0.88, -0.05], from: [0.25, 0.05, -1], height: 0.2, width: 0.17, show: { ...each(["gluteus_maximus_left"], MUSCLE, 0.25), ...each(["piriformis_left"], MUSCLE), ...each(["inferior_gluteal_artery_left", "superior_gluteal_artery_left"], ART), ...each(["sacrum", "hip_bone_left"], "#d8ccb4") } },
};
