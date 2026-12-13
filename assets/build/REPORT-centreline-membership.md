# Centreline membership: what changed (M21 EB)

Hand-assembled for the EB gate from `assets/build/located-in.json` before and after the change (SPEC-circulatory §5.2): 642 curve-built structures (39 organ ducts and tubes, 391 arteries, 212 veins) are now placed by their centreline samples, every 5 mm, instead of their high-LOD mesh vertices. Nothing else changed: the bones, muscles, ligaments, cartilage, organs with a mesh, membranes, lymph nodes and the heart keep their regions.

**70 structures change regions** (3 organs, 38 arteries, 29 veins). Each row gives the regions gained (+) and lost (−) with their share before → after (the threshold is 15 %), then the regions now.

Most are small vessels crossing the 15 % line by a few points: the share of a thin vessel's length, not of its tube's surface, decides. The ones to look at are flagged in QUESTIONS 185: the superior vena cava and the brachiocephalic trunk now sit in the thoracic wall alone, because the mediastinum's box doesn't reach their centrelines (it was fitted round the airways and oesophagus).

## Organs (3)

| Structure | Change (share before → after) | Regions now |
| --- | --- | --- |
| `jejunum` | +pelvic_cavity (13 % → 16 %) | abdominal_cavity_lower, pelvis, pelvic_cavity |
| `oesophagus` | −abdominal_cavity_upper (18 % → 10 %) | anterior_neck, mediastinum |
| `ureter_left` | +abdominal_cavity_lower (12 % → 16 %) | abdominal_cavity_lower, retroperitoneum, pelvis, pelvic_cavity |

## Arteries (38)

| Structure | Change (share before → after) | Regions now |
| --- | --- | --- |
| `right_inferolateral_branch_of_right_coronary_artery` | −abdominal_cavity_upper (17 % → 12 %) | pleural_cavity_left |
| `accessory_branch_of_middle_meningeal_artery_left` | −ear (21 % → 12 %) | cranium, face |
| `accessory_branch_of_middle_meningeal_artery_right` | −ear (21 % → 12 %) | cranium, face |
| `anterior_circumflex_humeral_artery_left` | +thoracic_wall (8 % → 16 %) | thoracic_wall, shoulder_left |
| `anterior_circumflex_humeral_artery_right` | +thoracic_wall (8 % → 16 %) | thoracic_wall, shoulder_right |
| `anterior_ethmoidal_artery_left` | +orbit (8 % → 18 %) | cranium, face, orbit |
| `anterior_ethmoidal_artery_right` | +orbit (8 % → 18 %) | cranium, face, orbit |
| `aortic_arch` | −anterior_neck (16 % → 0 %), −pleural_cavity_left (24 % → 0 %) | mediastinum |
| `ascending_pharyngeal_artery_left` | −cranium (17 % → 7 %) | face, oral_cavity |
| `ascending_pharyngeal_artery_right` | −cranium (17 % → 7 %) | face, oral_cavity |
| `brachiocephalic_trunk` | +thoracic_wall (100 % → 100 %), −mediastinum (21 % → 0 %) | anterior_neck, thoracic_wall |
| `common_carotid_artery_right` | +thoracic_wall (69 % → 47 %), −pleural_cavity_right (23 % → 6 %) | anterior_neck, posterior_neck, thoracic_wall |
| `deep_cervical_artery_left` | +pleural_cavity_left (14 % → 18 %), −thoracic_wall (39 % → 36 %) | anterior_neck, posterior_neck, pleural_cavity_left |
| `deep_cervical_artery_right` | +pleural_cavity_right (10 % → 18 %), −thoracic_wall (39 % → 36 %) | anterior_neck, posterior_neck, pleural_cavity_right |
| `descending_palatine_artery_left` | +cranium (14 % → 33 %) | cranium, face, oral_cavity |
| `descending_palatine_artery_right` | +cranium (14 % → 33 %) | cranium, face, oral_cavity |
| `inferior_alveolar_artery_left` | +cranium (13 % → 18 %) | cranium, face, oral_cavity, anterior_neck |
| `inferior_alveolar_artery_right` | +cranium (13 % → 18 %) | cranium, face, oral_cavity, anterior_neck |
| `inferior_epigastric_artery_right` | −pelvic_cavity (16 % → 15 %) | abdominal_cavity_lower, pelvis |
| `maxillary_artery_left` | +cranium (9 % → 19 %) | cranium, face, oral_cavity |
| `maxillary_artery_right` | +cranium (9 % → 19 %) | cranium, face, oral_cavity |
| `occipital_artery_left` | +posterior_neck (5 % → 19 %) | cranium, posterior_neck |
| `occipital_artery_right` | +posterior_neck (5 % → 19 %) | cranium, posterior_neck |
| `posterior_lateral_nasal_branches_of_sphenopalatine_artery_left` | +orbit (12 % → 15 %), −cranium (26 % → 13 %) | face, orbit |
| `posterior_lateral_nasal_branches_of_sphenopalatine_artery_right` | +orbit (12 % → 15 %), −cranium (26 % → 13 %) | face, orbit |
| `renal_artery_right` | +retroperitoneum (11 % → 20 %) | abdominal_cavity_upper, retroperitoneum |
| `subclavian_artery_left` | +mediastinum (15 % → 21 %) | anterior_neck, mediastinum, pleural_cavity_left |
| `superficial_epigastric_artery_left` | −pelvis (16 % → 15 %) | abdominal_cavity_lower |
| `superficial_epigastric_artery_right` | −pelvis (16 % → 15 %) | abdominal_cavity_lower |
| `superficial_temporal_artery_left` | +ear (14 % → 21 %) | cranium, ear |
| `superficial_temporal_artery_right` | +ear (14 % → 21 %) | cranium, ear |
| `supra_orbital_artery_left` | +face (12 % → 23 %) | cranium, face, orbit |
| `supra_orbital_artery_right` | +face (12 % → 23 %) | cranium, face, orbit |
| `thoracic_aorta` | −pleural_cavity_left (20 % → 0 %) | mediastinum |
| `ulnar_artery_left` | −wrist_hand_left (19 % → 14 %) | elbow_left, forearm_left |
| `ulnar_artery_right` | −wrist_hand_right (19 % → 14 %) | elbow_right, forearm_right |
| `vertebral_artery_left` | +thoracic_wall (8 % → 16 %) | cranium, anterior_neck, posterior_neck, thoracic_wall |
| `vertebral_artery_right` | +thoracic_wall (8 % → 16 %) | cranium, anterior_neck, posterior_neck, thoracic_wall |

## Veins (29)

| Structure | Change (share before → after) | Regions now |
| --- | --- | --- |
| `accessory_hemi_azygos_vein` | −mediastinum (15 % → 15 %) | anterior_neck, pleural_cavity_left |
| `anterior_circumflex_humeral_vein_left` | +arm_left (10 % → 16 %) | thoracic_wall, shoulder_left, arm_left |
| `anterior_circumflex_humeral_vein_right` | +arm_right (10 % → 16 %) | thoracic_wall, shoulder_right, arm_right |
| `common_facial_vein_left` | +posterior_neck (14 % → 25 %) | face, oral_cavity, posterior_neck |
| `common_facial_vein_right` | +posterior_neck (14 % → 25 %) | face, oral_cavity, posterior_neck |
| `common_iliac_vein_left` | +retroperitoneum (14 % → 15 %) | abdominal_cavity_lower, retroperitoneum, pelvis |
| `common_iliac_vein_right` | −retroperitoneum (25 % → 8 %) | abdominal_cavity_lower, pelvis |
| `external_iliac_vein_left` | +retroperitoneum (14 % → 17 %) | abdominal_cavity_lower, retroperitoneum, pelvis, pelvic_cavity |
| `external_jugular_vein_left` | +pleural_cavity_left (14 % → 25 %), −face (17 % → 11 %), −thoracic_wall (17 % → 32 %) | anterior_neck, posterior_neck, pleural_cavity_left |
| `external_jugular_vein_right` | +pleural_cavity_right (14 % → 25 %), −face (17 % → 11 %), −thoracic_wall (17 % → 32 %) | anterior_neck, posterior_neck, pleural_cavity_right |
| `internal_jugular_vein_left` | +pleural_cavity_left (8 % → 16 %), −thoracic_wall (16 % → 22 %) | cranium, face, ear, anterior_neck, posterior_neck, pleural_cavity_left |
| `medial_circumflex_femoral_veins_left` | −abdominal_wall (18 % → 11 %) | pelvis, hip_gluteal_left |
| `medial_circumflex_femoral_veins_right` | −abdominal_wall (18 % → 11 %) | pelvis, hip_gluteal_right |
| `posterior_division_of_retromandibular_vein_left` | +cranium (7 % → 20 %) | cranium, face, posterior_neck |
| `posterior_division_of_retromandibular_vein_right` | +cranium (7 % → 20 %) | cranium, face, posterior_neck |
| `radial_veins_left` | −wrist_hand_left (24 % → 15 %) | elbow_left, forearm_left |
| `radial_veins_right` | −wrist_hand_right (24 % → 15 %) | elbow_right, forearm_right |
| `renal_vein_left` | −abdominal_cavity_lower (21 % → 7 %) | abdominal_cavity_upper |
| `superficial_epigastric_vein_left` | −hip_gluteal_left (17 % → 12 %) | abdominal_wall |
| `superficial_epigastric_vein_right` | −hip_gluteal_right (17 % → 12 %) | abdominal_wall |
| `superior_vena_cava` | +thoracic_wall (100 % → 100 %), −pleural_cavity_right (44 % → 0 %) | thoracic_wall |
| `transverse_sinus_left` | +posterior_neck (15 % → 17 %) | cranium, posterior_neck |
| `transverse_sinus_right` | +posterior_neck (15 % → 17 %) | cranium, posterior_neck |
| `ulnar_veins_left` | −wrist_hand_left (45 % → 15 %) | elbow_left, forearm_left |
| `ulnar_veins_right` | −wrist_hand_right (45 % → 15 %) | elbow_right, forearm_right |
| `vertebral_vein_left` | +pleural_cavity_left (15 % → 18 %), −thoracic_wall (23 % → 25 %) | cranium, anterior_neck, posterior_neck, pleural_cavity_left |
| `vertebral_vein_right` | +pleural_cavity_right (14 % → 18 %), −thoracic_wall (23 % → 25 %) | cranium, anterior_neck, posterior_neck, pleural_cavity_right |
| `right_colic_vein` | −pelvis (24 % → 12 %) | abdominal_cavity_lower |
| `superior_mesenteric_vein` | +abdominal_cavity_upper (15 % → 23 %) | abdominal_cavity_upper, abdominal_cavity_lower, pelvis |

## Home chunks (5)

A curve-built structure's home (the chunk its geometry goes in) is the samples' too. Four vessels move chunk, so their layers' pelvis and lower-limb chunks were re-split from EA's raw build (no Blender run; every other chunk file is byte-identical, and `check-models` passes). The ureter's home is recorded only (the organs layer isn't chunked).

| Structure | Home before → after |
| --- | --- |
| `ureter_right` | pelvis_perineum → abdomen |
| `superficial_external_pudendal_artery_left` | pelvis_perineum → lower_limb_left |
| `superficial_external_pudendal_artery_right` | pelvis_perineum → lower_limb_right |
| `external_pudendal_veins_left` | pelvis_perineum → lower_limb_left |
| `external_pudendal_veins_right` | pelvis_perineum → lower_limb_right |

## §5.3: the shoulder re-measure

After cavity precedence (M20) and the centreline samples, **no lung or heart vessel is `located_in` a shoulder region**, so the shoulder boxes aren't refitted (held by `tests/regionMembership.test.ts`). The shoulders hold the brachial, circumflex humeral, cephalic and circumflex scapular vessels only. Geometrically the shoulder boxes still reach far over the lungs: 25 left and 13 right lung or heart vessels have 15 % or more of their samples inside them (the left lung's medial basal segmental artery 100 %). The pleural cavities win by precedence. A later system admitted to the limbs but not the cavities would meet the overlap again.
