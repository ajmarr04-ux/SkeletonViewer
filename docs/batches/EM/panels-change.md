# M23 EM: the changed `panels.json` entries

Every entry of `tests/golden/panels.json` that the two new sections change (SPEC-circulatory.md §7.3). Approved by the user on 2026-12-21, with the cruciate ligaments added (QUESTIONS 195). Nothing else in any golden changes: `tiers`, `urls`, `search`, `tree` and `regions` are identical, and each of these entries differs from its golden only by the added sections (checked by stripping them and comparing).

The summary counts the entries with each section; the per-kind tables name the links (– = the section is left out).

| Kind | Entries | With Blood supply | With Venous drainage |
| --- | ---: | ---: | ---: |
| bone | 9 | 9 | 0 |
| tooth | 4 | 4 | 0 |
| muscle | 147 | 147 | 49 |
| muscle_part | 10 | 10 | 2 |
| ligament | 4 | 4 | 0 |
| organ | 18 | 17 | 10 |
| organ_part | 11 | 11 | 9 |
| gland | 7 | 7 | 2 |
| **all** | **210** | **209** | **72** |

Named by the vessels but left without the sections (QUESTIONS 195): 1 membrane (`greater_omentum`), 2 lymphoid organs (`spleen`, `thymus`). The heart's parts already show theirs as Supplied by / Drained by (M22).

## bone (9)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `calcaneus_left` | Calcaneal branches of fibular artery; Calcaneal branches of posterior tibial artery | – |
| `calcaneus_right` | Calcaneal branches of fibular artery; Calcaneal branches of posterior tibial artery | – |
| `fibula_left` | Fibular artery | – |
| `fibula_right` | Fibular artery | – |
| `humerus_left` | Anterior circumflex humeral artery | – |
| `humerus_right` | Anterior circumflex humeral artery | – |
| `mandible` | Inferior alveolar artery (left); Inferior alveolar artery (right) | – |
| `sacrum` | Median sacral artery | – |
| `sternum` | Internal thoracic artery (left); Internal thoracic artery (right) | – |

## tooth (4)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `tooth_16` | Posterior superior alveolar artery | – |
| `tooth_17` | Posterior superior alveolar artery | – |
| `tooth_26` | Posterior superior alveolar artery | – |
| `tooth_27` | Posterior superior alveolar artery | – |

## muscle (147)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `abductor_digiti_minimi_foot_left` | Lateral plantar artery | Lateral plantar veins |
| `abductor_digiti_minimi_foot_right` | Lateral plantar artery | Lateral plantar veins |
| `abductor_hallucis_left` | Medial plantar artery | Medial plantar veins |
| `abductor_hallucis_right` | Medial plantar artery | Medial plantar veins |
| `abductor_pollicis_longus_left` | Posterior interosseous artery | – |
| `abductor_pollicis_longus_right` | Posterior interosseous artery | – |
| `adductor_brevis_left` | Deep femoral artery | – |
| `adductor_brevis_right` | Deep femoral artery | – |
| `adductor_longus_left` | Deep femoral artery | – |
| `adductor_longus_right` | Deep femoral artery | – |
| `adductor_magnus_left` | Perforating femoral arteries | Perforating veins |
| `adductor_magnus_right` | Perforating femoral arteries | Perforating veins |
| `anconeus_left` | Recurrent interosseous artery | – |
| `anconeus_right` | Recurrent interosseous artery | – |
| `biceps_brachii_left` | Brachial artery | – |
| `biceps_brachii_right` | Brachial artery | – |
| `brachialis_left` | Brachial artery | – |
| `brachialis_right` | Brachial artery | – |
| `brachioradialis_left` | Radial artery; Radial collateral artery | – |
| `brachioradialis_right` | Radial artery; Radial collateral artery | – |
| `bucinator_left` | Buccal artery | – |
| `bucinator_right` | Buccal artery | – |
| `coracobrachialis_left` | Brachial artery | – |
| `coracobrachialis_right` | Brachial artery | – |
| `deltoid_left` | Posterior circumflex humeral artery | – |
| `deltoid_right` | Posterior circumflex humeral artery | – |
| `diaphragm` | Musculophrenic artery (left); Musculophrenic artery (right) | Musculophrenic veins (left); Musculophrenic veins (right) |
| `extensor_digitorum_brevis_left` | Lateral tarsal artery | – |
| `extensor_digitorum_brevis_right` | Lateral tarsal artery | – |
| `extensor_digitorum_left` | Posterior interosseous artery | – |
| `extensor_digitorum_longus_left` | Anterior tibial artery | Anterior tibial veins |
| `extensor_digitorum_longus_right` | Anterior tibial artery | Anterior tibial veins |
| `extensor_digitorum_right` | Posterior interosseous artery | – |
| `extensor_hallucis_longus_left` | Anterior tibial artery | Anterior tibial veins |
| `extensor_hallucis_longus_right` | Anterior tibial artery | Anterior tibial veins |
| `extensor_indicis_left` | Posterior interosseous artery | – |
| `extensor_indicis_right` | Posterior interosseous artery | – |
| `extensor_pollicis_brevis_left` | Posterior interosseous artery | – |
| `extensor_pollicis_brevis_right` | Posterior interosseous artery | – |
| `extensor_pollicis_longus_left` | Posterior interosseous artery | – |
| `extensor_pollicis_longus_right` | Posterior interosseous artery | – |
| `fibularis_brevis_left` | Fibular artery | Fibular veins |
| `fibularis_brevis_right` | Fibular artery | Fibular veins |
| `fibularis_longus_left` | Fibular artery | – |
| `fibularis_longus_right` | Fibular artery | – |
| `flexor_carpi_radialis_left` | Radial artery | – |
| `flexor_carpi_radialis_right` | Radial artery | – |
| `flexor_carpi_ulnaris_left` | Ulnar artery | – |
| `flexor_carpi_ulnaris_right` | Ulnar artery | – |
| `flexor_digitorum_brevis_left` | Lateral plantar artery; Medial plantar artery | – |
| `flexor_digitorum_brevis_right` | Lateral plantar artery; Medial plantar artery | – |
| `flexor_digitorum_longus_left` | Posterior tibial artery | Posterior tibial veins |
| `flexor_digitorum_longus_right` | Posterior tibial artery | Posterior tibial veins |
| `flexor_digitorum_profundus_left` | Ulnar artery | – |
| `flexor_digitorum_profundus_right` | Ulnar artery | – |
| `flexor_digitorum_superficialis_left` | Ulnar artery | – |
| `flexor_digitorum_superficialis_right` | Ulnar artery | – |
| `flexor_hallucis_brevis_left` | Medial plantar artery | Medial plantar veins |
| `flexor_hallucis_brevis_right` | Medial plantar artery | Medial plantar veins |
| `flexor_hallucis_longus_left` | Fibular artery | Fibular veins |
| `flexor_hallucis_longus_right` | Fibular artery | Fibular veins |
| `gluteus_maximus_left` | Inferior gluteal artery; Superior gluteal artery | Inferior gluteal veins; Superior gluteal veins |
| `gluteus_maximus_right` | Inferior gluteal artery; Superior gluteal artery | Inferior gluteal veins; Superior gluteal veins |
| `gluteus_medius_left` | Superior gluteal artery | Superior gluteal veins |
| `gluteus_medius_right` | Superior gluteal artery | Superior gluteal veins |
| `gluteus_minimus_left` | Superior gluteal artery | Superior gluteal veins |
| `gluteus_minimus_right` | Superior gluteal artery | Superior gluteal veins |
| `iliacus_left` | Iliacus branch of iliolumbar artery; Iliolumbar artery | Iliolumbar vein |
| `iliacus_right` | Iliacus branch of iliolumbar artery; Iliolumbar artery | Iliolumbar vein |
| `inferior_rectus_left` | Ophthalmic artery | – |
| `inferior_rectus_right` | Ophthalmic artery | – |
| `infraspinatus_left` | Circumflex scapular artery; Suprascapular artery | – |
| `infraspinatus_right` | Circumflex scapular artery; Suprascapular artery | – |
| `lateral_pterygoid_left` | Maxillary artery | – |
| `lateral_pterygoid_right` | Maxillary artery | – |
| `lateral_rectus_left` | Lacrimal artery; Ophthalmic artery | – |
| `lateral_rectus_right` | Lacrimal artery; Ophthalmic artery | – |
| `latissimus_dorsi_left` | Thoracodorsal artery | Thoracodorsal vein |
| `latissimus_dorsi_right` | Thoracodorsal artery | Thoracodorsal vein |
| `levator_palpebrae_superioris_left` | Ophthalmic artery | – |
| `levator_palpebrae_superioris_right` | Ophthalmic artery | – |
| `levator_scapulae_left` | Deep branch of transverse cervical artery | – |
| `levator_scapulae_right` | Deep branch of transverse cervical artery | – |
| `masseter_left` | Maxillary artery; Transverse facial artery | – |
| `masseter_right` | Maxillary artery; Transverse facial artery | – |
| `medial_pterygoid_left` | Maxillary artery | – |
| `medial_pterygoid_right` | Maxillary artery | – |
| `medial_rectus_left` | Ophthalmic artery | – |
| `medial_rectus_right` | Ophthalmic artery | – |
| `mylohyoid_left` | Mylohyoid branch of inferior alveolar artery; Submental artery | – |
| `mylohyoid_right` | Mylohyoid branch of inferior alveolar artery; Submental artery | – |
| `obturator_externus_left` | Medial circumflex femoral artery; Obturator artery | – |
| `obturator_externus_right` | Medial circumflex femoral artery; Obturator artery | – |
| `pectoralis_major_left` | Lateral thoracic artery; Pectoral branches of thoraco-acromial artery | – |
| `pectoralis_major_right` | Lateral thoracic artery; Pectoral branches of thoraco-acromial artery | – |
| `pectoralis_minor_left` | Lateral thoracic artery; Pectoral branches of thoraco-acromial artery | – |
| `pectoralis_minor_right` | Lateral thoracic artery; Pectoral branches of thoraco-acromial artery | – |
| `psoas_major_left` | External iliac artery; Iliolumbar artery | Iliolumbar vein |
| `psoas_major_right` | External iliac artery; Iliolumbar artery | Iliolumbar vein |
| `quadratus_plantae_left` | Lateral plantar artery | Lateral plantar veins |
| `quadratus_plantae_right` | Lateral plantar artery | Lateral plantar veins |
| `rectus_abdominis_left` | Inferior epigastric artery; Superior epigastric artery | Inferior epigastric vein; Superior epigastric veins |
| `rectus_abdominis_right` | Inferior epigastric artery; Superior epigastric artery | Inferior epigastric vein; Superior epigastric veins |
| `rectus_femoris_left` | Lateral circumflex femoral artery | Lateral circumflex femoral veins |
| `rectus_femoris_right` | Lateral circumflex femoral artery | Lateral circumflex femoral veins |
| `rhomboid_major_left` | Deep branch of transverse cervical artery | – |
| `rhomboid_major_right` | Deep branch of transverse cervical artery | – |
| `rhomboid_minor_left` | Deep branch of transverse cervical artery | – |
| `rhomboid_minor_right` | Deep branch of transverse cervical artery | – |
| `semimembranosus_left` | Perforating femoral arteries | Perforating veins |
| `semimembranosus_right` | Perforating femoral arteries | Perforating veins |
| `semitendinosus_left` | Perforating femoral arteries | Perforating veins |
| `semitendinosus_right` | Perforating femoral arteries | Perforating veins |
| `serratus_anterior_left` | Lateral thoracic artery; Thoracodorsal artery | – |
| `serratus_anterior_right` | Lateral thoracic artery; Thoracodorsal artery | – |
| `soleus_left` | Fibular artery | Fibular veins |
| `soleus_right` | Fibular artery | Fibular veins |
| `sternocleidomastoid_left` | Occipital artery | – |
| `sternocleidomastoid_right` | Occipital artery | – |
| `superior_oblique_left` | Ophthalmic artery | – |
| `superior_oblique_right` | Ophthalmic artery | – |
| `superior_rectus_left` | Ophthalmic artery | – |
| `superior_rectus_right` | Ophthalmic artery | – |
| `supinator_left` | Posterior interosseous artery | – |
| `supinator_right` | Posterior interosseous artery | – |
| `supraspinatus_left` | Suprascapular artery | – |
| `supraspinatus_right` | Suprascapular artery | – |
| `temporalis_left` | Anterior deep temporal artery; Posterior deep temporal artery | – |
| `temporalis_right` | Anterior deep temporal artery; Posterior deep temporal artery | – |
| `tensor_fasciae_latae_left` | Superior gluteal artery | – |
| `tensor_fasciae_latae_right` | Superior gluteal artery | – |
| `teres_minor_left` | Circumflex scapular artery; Posterior circumflex humeral artery | – |
| `teres_minor_right` | Circumflex scapular artery; Posterior circumflex humeral artery | – |
| `tibialis_anterior_left` | Anterior tibial artery | Anterior tibial veins |
| `tibialis_anterior_right` | Anterior tibial artery | Anterior tibial veins |
| `tibialis_posterior_left` | Posterior tibial artery | Posterior tibial veins |
| `tibialis_posterior_right` | Posterior tibial artery | Posterior tibial veins |
| `transversus_thoracis_left` | Internal thoracic artery | – |
| `transversus_thoracis_right` | Internal thoracic artery | – |
| `trapezius_left` | Superficial branch of transverse cervical artery | – |
| `trapezius_right` | Superficial branch of transverse cervical artery | – |
| `triceps_brachii_left` | Deep brachial artery | – |
| `triceps_brachii_right` | Deep brachial artery | – |
| `vastus_intermedius_left` | Descending branch of lateral circumflex femoral artery | – |
| `vastus_intermedius_right` | Descending branch of lateral circumflex femoral artery | – |
| `vastus_lateralis_left` | Descending branch of lateral circumflex femoral artery; Lateral circumflex femoral artery | Lateral circumflex femoral veins |
| `vastus_lateralis_right` | Descending branch of lateral circumflex femoral artery; Lateral circumflex femoral artery | Lateral circumflex femoral veins |

## muscle_part (10)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `biceps_femoris_long_head_left` | Perforating femoral arteries | Perforating veins |
| `biceps_femoris_long_head_right` | Perforating femoral arteries | Perforating veins |
| `digastric_anterior_belly_left` | Submental artery | – |
| `digastric_anterior_belly_right` | Submental artery | – |
| `gastrocnemius_lateral_head_left` | Popliteal artery | – |
| `gastrocnemius_lateral_head_right` | Popliteal artery | – |
| `gastrocnemius_medial_head_left` | Popliteal artery | – |
| `gastrocnemius_medial_head_right` | Popliteal artery | – |
| `occipitofrontalis_frontal_belly_left` | Supra-orbital artery | – |
| `occipitofrontalis_frontal_belly_right` | Supra-orbital artery | – |

## ligament (4)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `anterior_cruciate_ligament_left` | Middle genicular artery | – |
| `anterior_cruciate_ligament_right` | Middle genicular artery | – |
| `posterior_cruciate_ligament_left` | Middle genicular artery | – |
| `posterior_cruciate_ligament_right` | Middle genicular artery | – |

## organ (18)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `duodenum` | Anterior inferior pancreaticoduodenal artery; Gastroduodenal artery; Inferior pancreaticoduodenal artery | – |
| `ileum` | Ileal branch of ileocolic artery; Superior mesenteric artery | Superior mesenteric vein |
| `jejunum` | Superior mesenteric artery | Superior mesenteric vein |
| `kidney_left` | Anterior branch of renal artery; Posterior branch of renal artery | Renal vein |
| `kidney_right` | Anterior branch of renal artery; Posterior branch of renal artery | Renal vein |
| `liver` | Proper hepatic artery | Hepatic veins |
| `nasal_cavity_mucosa` | Anterior ethmoidal artery (left); Anterior ethmoidal artery (right); Posterior lateral nasal branches of sphenopalatine artery (left); Posterior lateral nasal branches of sphenopalatine artery (right) | – |
| `oesophagus` | Left gastric artery; Thoracic aorta | Azygos vein |
| `pancreas` | Anterior inferior pancreaticoduodenal artery; Gastroduodenal artery; Inferior pancreaticoduodenal artery; Splenic artery | Splenic vein |
| `parotid_gland_left` | Transverse facial artery | – |
| `parotid_gland_right` | Transverse facial artery | – |
| `pharynx` | Ascending pharyngeal artery (left); Ascending pharyngeal artery (right) | – |
| `rectum` | Superior anorectal artery | Inferior mesenteric vein |
| `soft_palate` | Descending palatine artery (left); Descending palatine artery (right) | – |
| `stomach` | Gastroduodenal artery; Left gastric artery; Splenic artery | Left gastro-omental vein; Right gastro-omental vein; Splenic vein |
| `submandibular_gland_left` | Facial artery | – |
| `submandibular_gland_right` | Facial artery | – |
| `tongue` | – | Lingual vein (left); Lingual vein (right) |

## organ_part (11)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `ascending_colon` | Colic branch of ileocolic artery; Right colic artery | Right colic vein |
| `caecum` | Ileocolic artery | – |
| `descending_colon` | Descending branch of left colic artery | Inferior mesenteric vein |
| `inferior_lobe_lung_left` | Anterior basal segmental artery of lung; Lateral basal segmental artery of lung; Medial basal segmental artery of lung; Posterior basal segmental artery of lung; Superior segmental artery of lung | Inferior basal vein of lung; Inferior pulmonary vein; Superior basal vein of lung; Superior vein of lung |
| `inferior_lobe_lung_right` | Anterior basal segmental artery of lung; Lateral basal segmental artery of lung; Medial basal segmental artery of lung; Posterior basal segmental artery of lung; Superior segmental artery of lung | Inferior basal vein of lung; Inferior pulmonary vein; Superior basal vein of lung; Superior vein of lung |
| `middle_lobe_lung_right` | Lateral segmental artery of lung; Medial segmental artery of lung | Lateral vein of lung; Medial vein of lung; Superior pulmonary vein |
| `sigmoid_colon` | Sigmoid arteries | Sigmoid veins |
| `superior_lobe_lung_left` | Anterior segmental artery of lung; Apical segmental artery of lung; Inferior lingular artery of lung; Posterior segmental artery of lung; Superior lingular artery of lung | Anterior vein of lung; Apicoposterior vein of lung; Inferior lingular vein of lung; Lingular vein of lung; Superior lingular vein of lung; Superior pulmonary vein |
| `superior_lobe_lung_right` | Anterior segmental artery of lung; Apical segmental artery of lung; Posterior segmental artery of lung | Anterior vein of lung; Apical vein of lung; Posterior vein of lung; Superior pulmonary vein |
| `transverse_colon` | Ascending branch of left colic artery; Middle colic artery | Middle colic vein |
| `vermiform_appendix` | Appendicular artery | – |

## gland (7)

| ID | Blood supply | Venous drainage |
| --- | --- | --- |
| `inferior_parathyroid_gland_left` | Inferior thyroid artery | – |
| `inferior_parathyroid_gland_right` | Inferior thyroid artery | – |
| `superior_parathyroid_gland_left` | Inferior thyroid artery | – |
| `superior_parathyroid_gland_right` | Inferior thyroid artery | – |
| `suprarenal_gland_left` | Inferior suprarenal artery | Renal vein |
| `suprarenal_gland_right` | Inferior suprarenal artery | – |
| `thyroid_gland` | Inferior thyroid artery (left); Inferior thyroid artery (right) | Brachiocephalic vein (left); Superior thyroid vein (left); Superior thyroid vein (right) |
