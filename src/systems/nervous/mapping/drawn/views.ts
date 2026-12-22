/** The drawn nerves: the pictures (glTF metres; the patient's left is +x, the body faces +z). */
export const NERVE = "#e8d27a";
export const NEW = "#3fb8ff";

export type Shot = { target: [number, number, number]; from: [number, number, number]; height: number; width: number; show: Record<string, [colour: string, opacity: number]> };

const ART = "#b40404";
const VEIN = "#2a66fc";
const MUSCLE = "#a5483f";
const each = (ids: string[], colour: string, opacity = 1) => Object.fromEntries(ids.map((id) => [id, [colour, opacity] as [string, number]]));
const both = (id: string) => [`${id}_left`, `${id}_right`];
const BONE = "#d8ccb4";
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
  "neck-left": { target: [0.045, 1.52, 0], from: [1, 0.05, 0.15], height: 0.3, width: 0.25, show: { ...each(["sternocleidomastoid_left"], MUSCLE, 0.45), ...each(["mandible", "hyoid_bone", "temporal_bone_left", "occipital_bone", "parietal_bone_left"], BONE), ...each(["external_carotid_artery_left", "internal_carotid_artery_left", "common_carotid_artery_left"], ART) } },
  "ansa-front": { target: [0.02, 1.48, 0.02], from: [0.35, 0, 1], height: 0.14, width: 0.12, show: { ...each(["thyroid_gland"], "#b8574a"), ...each(["hyoid_bone"], BONE), ...each(["internal_jugular_vein_left"], VEIN), ...each(["external_carotid_artery_left", "internal_carotid_artery_left", "common_carotid_artery_left"], ART), ...each(["omohyoid_left", "sternohyoid_left", "sternothyroid_left", "thyrohyoid_left"], MUSCLE, 0.4) } },
  "rami-back": { target: [0, 1.3, -0.05], from: [0.25, 0.05, -1], height: 0.52, width: 0.3, show: each(["sacrum", ...[3, 4, 5, 6, 7].map((n) => `vertebra_c${n}`), ...Array.from({ length: 12 }, (_, i) => `vertebra_t${i + 1}`), "vertebra_l1", "vertebra_l2"], BONE) },
  "occipital-back": { target: [0, 1.57, -0.05], from: [0.2, 0.1, -1], height: 0.22, width: 0.18, show: { ...each(["occipital_bone", "vertebra_c1", "vertebra_c2", "vertebra_c3"], BONE), ...each([...both("obliquus_inferior_capitis"), ...both("obliquus_superior_capitis"), ...both("rectus_posterior_major_capitis")], MUSCLE, 0.8), ...each(["occipital_artery_left", "occipital_artery_right"], ART) } },
  "splanchnic-front": { target: [0, 1.2, -0.03], from: [0.35, 0.05, 1], height: 0.38, width: 0.3, show: { ...each(Array.from({ length: 8 }, (_, i) => `vertebra_t${i + 5}`), BONE), ...each(["coeliac_trunk", "abdominal_aorta"], ART, 0.6), ...each(["diaphragm"], MUSCLE, 0.2) } },
  "subcostal-left": { target: [0.06, 1.05, 0.02], from: [1, 0.05, 0.3], height: 0.32, width: 0.27, show: each(["rib_10_left", "rib_11_left", "rib_12_left", "vertebra_t12", "vertebra_l1", "vertebra_l2", "hip_bone_left"], BONE) },
  "brachial-front": { target: [0.1, 1.4, -0.01], from: [0.1, 0.15, 1], height: 0.16, width: 0.14, show: {} },
  "trigeminal-left": { target: [0.018, 1.585, 0.02], from: [1, 0.35, 0.5], height: 0.12, width: 0.1, show: {} },
  "pelvis-back": { target: [0.035, 0.865, -0.03], from: [0.35, 0.05, -1], height: 0.17, width: 0.15, show: { ...each(["sacrum", "coccyx"], BONE), ...each(["hip_bone_left"], BONE, 0.35), ...each(["obturator_internus_left", "coccygeus_left"], MUSCLE, 0.5), ...each(["external_anal_sphincter_left"], MUSCLE), ...each(["internal_pudendal_artery_left"], ART) } },
  "pelvis-below": { target: [0.02, 0.84, -0.025], from: [0.25, -1, 0.1], height: 0.16, width: 0.14, show: { ...each(["coccyx"], BONE), ...each(["hip_bone_left"], BONE, 0.35), ...each(["obturator_internus_left", "iliococcygeus_left", "pubococcygeus_left"], MUSCLE, 0.45), ...each(["external_anal_sphincter_left"], MUSCLE), ...each(["internal_pudendal_artery_left"], ART) } },
};
