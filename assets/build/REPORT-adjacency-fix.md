# The adjacency fix (M22 EDA, QUESTIONS 188)

Every pair that the fix (each hit's distance checked; every pair measured both ways) removed from or added to the committed neighbour files, by source structure. Written once in EDA for the user's review of the golden change; the files themselves are `assets/build/adjacency-{organs,lymph,heart}.json`.

| File | Before | After | Gone | New |
| --- | ---: | ---: | ---: | ---: |
| Organs and membranes (`adjacent_to`) | 820 | 834 | 222 | 236 |
| Lymphatic (`lymph_adjacent_to`) | 851 | 589 | 265 | 3 |
| Heart (`heart_adjacent_to`) | 133 | 140 | 23 | 30 |

## Organs and membranes (`adjacent_to`): 820 → 834 pairs (222 gone, 236 new)

| Structure | Gone | New |
| --- | --- | --- |
| Accessory parotid gland (left) | Zygomatic bone (left), Zygomaticus major (left) | — |
| Accessory parotid gland (right) | Zygomatic bone (right), Zygomaticus major (right) | — |
| Anterior basal segmental bronchus (left) | Internal intercostal muscles (left), Lateral basal segmental bronchus (left), Superior lobe of lung (left) | — |
| Anterior basal segmental bronchus (right) | Diaphragm, Inferior lobe of lung (right), Medial basal segmental bronchus (right), Middle lobe of lung (right), Pleura, Transversus abdominis (right) | — |
| Anterior lateral segment of liver (VI) | Diaphragm, Posterior segment of liver (I), Transversus abdominis (right) | — |
| Anterior medial segment of liver (V) | Diaphragm | — |
| Anterior segmental bronchus (left) | External intercostal muscles (left), Innermost intercostal muscles (left), Internal intercostal muscles (left), Rib 3 (left), Sternocostal head of pectoralis major (left) | — |
| Anterior segmental bronchus (right) | Innermost intercostal muscles (right), Intermediate bronchus (right), Internal intercostal muscles (right), Posterior segmental bronchus (right), Sternocostal head of pectoralis major (right) | — |
| Anteromedial basal segmental bronchus (left) | Internal intercostal muscles (left), Superior lobe of lung (left) | — |
| Apical segmental bronchus (right) | External intercostal muscles (right), Posterior segmental bronchus (right) | — |
| Apicoposterior segmental bronchus (left) | External intercostal muscles (left), Innermost intercostal muscles (left), Rib 1 (left), Rib 2 (left), Scalenus medius (left) | — |
| Ascending colon | Gluteus minimus (right), Greater omentum, Transverse colon | — |
| Bile duct | Left medial segment of liver (IV) | — |
| Descending colon | Kidney (left), Sacrum, Urinary bladder | Anterior sacro-iliac ligament (left) |
| Duodenum | Mucosa of stomach, Omental taenia | — |
| Epiglottis | Sternohyoid (left), Sternohyoid (right) | — |
| Free taenia | Kidney (right) | — |
| Gallbladder | Lesser omentum | — |
| Gingiva | Parotid duct (left), Parotid duct (right) | Depressor anguli oris (left), Depressor anguli oris (right), Depressor septi nasi (left), Depressor septi nasi (right), Genioglossus (left), Genioglossus (right), Inferior nasal concha (left), Inferior nasal concha (right), Levator anguli oris (left), Levator anguli oris (right), Levator labii superioris (left), Levator labii superioris (right), Lower left canine (left), Lower left first premolar (left), Lower left lateral incisor (left), Lower right canine (right), Lower right first premolar (right), Lower right lateral incisor (right), Medial pterygoid (left), Medial pterygoid (right), Mentalis (left), Mentalis (right), Mylohyoid (left), Mylohyoid (right), Risorius (left), Risorius (right), Upper left canine (left), Upper left first premolar (left), Upper left lateral incisor (left), Upper left second premolar (left), Upper right canine (right), Upper right first premolar (right), Upper right lateral incisor (right), Upper right second premolar (right), Zygomaticus major (left), Zygomaticus major (right), Zygomaticus minor (left), Zygomaticus minor (right) |
| Greater omentum | Ascending colon, Diaphragm, Internal abdominal oblique (left), Internal abdominal oblique (right), Linea alba, Rectus abdominis (left), Rectus abdominis (right) | — |
| Inferior lingular segmental bronchus (left) | External intercostal muscles (left), Inferior lobe of lung (left), Innermost intercostal muscles (left), Internal intercostal muscles (left), Rib 5 (left), Sternocostal head of pectoralis major (left) | — |
| Inferior lobar bronchus (right) | Pleura | — |
| Inferior lobe of lung (left) | External intercostal muscles (left), Inferior lingular segmental bronchus (left), Internal intercostal muscles (left), Superior lobar bronchus (left) | Costal cartilage of rib 6 (left), Intervertebral disc T9-T10, Intra-articular ligament of head of rib (left), Radiate ligament of head of rib (left), Rib 10 (left), Rib 11 (left), Rib 5 (left), Rib 9 (left) |
| Inferior lobe of lung (right) | Anterior basal segmental bronchus (right), Anterior longitudinal ligament, External intercostal muscles (right), Intermediate bronchus (right), Lateral segmental bronchus (right), Medial segmental bronchus (right), Middle lobar bronchus (right) | Intervertebral disc T10-T11, Intervertebral disc T7-T8, Intervertebral disc T8-T9, Intervertebral disc T9-T10, Intra-articular ligament of head of rib (right), Radiate ligament of head of rib (right), Rib 10 (right), Rib 9 (right) |
| Inferior parathyroid gland (left) | C6 vertebra, Intervertebral disc C5-C6, Trachea | — |
| Inferior parathyroid gland (right) | C6 vertebra, Intervertebral disc C5-C6, Trachea | — |
| Intermediate bronchus (right) | Anterior segmental bronchus (right), Inferior lobe of lung (right), Main bronchus (left), Oesophagus, Posterior segmental bronchus (right) | — |
| Jejunum | Transversus abdominis (left) | — |
| Kidney (left) | Descending colon, Diaphragm, Transversus abdominis (left), Ureter (left) | — |
| Kidney (right) | Free taenia | — |
| Laryngopharynx | Anterior longitudinal ligament, Longus colli (left), Longus colli (right), Sternohyoid (left), Sternohyoid (right) | Ary-epiglottic part of oblique arytenoid (left), Ary-epiglottic part of oblique arytenoid (right), Posterior crico-arytenoid (left), Posterior crico-arytenoid (right), Stylohyoid (left), Stylohyoid (right), Stylopharyngeus (left), Stylopharyngeus (right) |
| Lateral basal segmental bronchus (left) | Anterior basal segmental bronchus (left), Internal intercostal muscles (left), Rib 8 (left), Rib 9 (left) | — |
| Lateral basal segmental bronchus (right) | External intercostal muscles (right), Internal intercostal muscles (right) | — |
| Lateral segmental bronchus (right) | Inferior lobe of lung (right), Innermost intercostal muscles (right), Rib 5 (right) | — |
| Left anterior lateral segment of liver (III) | Diaphragm, Internal abdominal oblique (left), Linea alba | — |
| Left medial segment of liver (IV) | Bile duct, Internal abdominal oblique (right), Middle lobe of lung (right), Pleura | — |
| Left posterior lateral segment of liver (II) | Pleura, Transversus thoracis (left) | — |
| Lesser omentum | Gallbladder | — |
| Main bronchus (left) | Intermediate bronchus (right) | — |
| Medial basal segmental bronchus (left) | Internal intercostal membrane (left), Rib 10 (left) | — |
| Medial basal segmental bronchus (right) | Anterior basal segmental bronchus (right), Middle lobar bronchus (right), Pleura, Posterior medial segment of liver (VIII) | — |
| Medial segmental bronchus (right) | Inferior lobe of lung (right), Middle lobe of lung (right), Pleura | — |
| Mesocolic taenia | External abdominal oblique (left), Gluteus minimus (left), Internal abdominal oblique (right), Psoas major (left), Sigmoid colon | — |
| Middle lobar bronchus (right) | Inferior lobe of lung (right), Medial basal segmental bronchus (right) | — |
| Middle lobe of lung (right) | Anterior basal segmental bronchus (right), External intercostal muscles (right), Internal intercostal muscles (right), Left medial segment of liver (IV), Medial segmental bronchus (right), Posterior medial segment of liver (VIII), Sternocostal head of pectoralis major (right), Superior segmental bronchus (right) | Costal cartilage of rib 4 (right), Costal cartilage of rib 5 (right), Costal cartilage of rib 6 (right) |
| Mucosa of nasal cavity | — | Depressor septi nasi (left), Depressor septi nasi (right), Lacrimal bone (left), Lacrimal bone (right), Levator labii superioris (left), Levator labii superioris (right), Levator nasolabialis (left), Levator nasolabialis (right), Orbicularis oris (left), Orbicularis oris (right), Upper left canine (left), Upper left central incisor (left), Upper left lateral incisor (left), Upper right canine (right), Upper right central incisor (right), Upper right lateral incisor (right) |
| Mucosa of stomach | Diaphragm, Duodenum, Pancreatic duct, Transverse colon, Transversus abdominis (left) | — |
| Nasopharynx | — | Inferior nasal concha (left), Inferior nasal concha (right), Palatopharyngeus (left), Palatopharyngeus (right) |
| Oesophagus | Intermediate bronchus (right) | C6 vertebra, External part of thyro-arytenoid (left), External part of thyro-arytenoid (right), Inferior pharyngeal constrictor (left), Inferior pharyngeal constrictor (right), Intervertebral disc C5-C6, Intervertebral disc C6-C7, Intervertebral disc C7-T1, Intervertebral disc T2-T3, Intervertebral disc T5-T6, Intervertebral disc T6-T7, Lateral crico-arytenoid (left), Lateral crico-arytenoid (right), Palatopharyngeus (left), Palatopharyngeus (right), Posterior crico-arytenoid (left), Posterior crico-arytenoid (right), Straight part of cricothyroid (left) |
| Omental taenia | Duodenum, Iliacus (left), Psoas major (left) | — |
| Oropharynx | Submandibular duct (left), Submandibular duct (right), Submandibular gland (left), Submandibular gland (right) | Depressor labii inferioris (left), Depressor labii inferioris (right), Levator anguli oris (left), Levator anguli oris (right), Lower left first molar (left), Lower left second molar (left), Lower left second premolar (left), Lower right first molar (right), Lower right second premolar (right), Orbicularis oris (left), Orbicularis oris (right), Palatine bone (left), Palatine bone (right), Stylohyoid (left), Stylohyoid (right), Stylohyoid ligament (left), Stylohyoid ligament (right), Stylopharyngeus (left), Stylopharyngeus (right), Upper left first molar (left), Upper left second premolar (left), Upper right first molar (right), Upper right second premolar (right) |
| Pancreatic duct | Mucosa of stomach, Stomach | — |
| Parotid duct (left) | Deep part of masseter (left), Gingiva, Maxilla (left), Zygomatic bone (left) | — |
| Parotid duct (right) | Deep part of masseter (right), Gingiva, Maxilla (right), Zygomatic bone (right) | — |
| Parotid gland (left) | Posterior belly of digastric (left), Sternocleidomastoid (left), Temporalis (left), Zygomatic bone (left) | — |
| Parotid gland (right) | Posterior belly of digastric (right), Sternocleidomastoid (right), Temporalis (right), Zygomatic bone (right) | — |
| Pleura | Anterior basal segmental bronchus (right), External intercostal muscles (left), External intercostal muscles (right), Inferior lobar bronchus (right), Left medial segment of liver (IV), Left posterior lateral segment of liver (II), Medial basal segmental bronchus (right), Medial segmental bronchus (right), Sternocostal head of pectoralis major (left), Sternocostal head of pectoralis major (right) | Anterior longitudinal ligament, Articular disc of sternoclavicular joint (right), Costal cartilage of rib 1 (left), Costal cartilage of rib 1 (right), Costal cartilage of rib 2 (left), Costal cartilage of rib 2 (right), Costal cartilage of rib 3 (left), Costal cartilage of rib 3 (right), Costal cartilage of rib 4 (left), Costal cartilage of rib 4 (right), Costal cartilage of rib 5 (left), Costal cartilage of rib 5 (right), Costal cartilage of rib 6 (left), Costal cartilage of rib 6 (right), Costoclavicular ligament (left), Costoclavicular ligament (right), Internal intercostal membrane (left), Internal intercostal membrane (right), Intervertebral disc T10-T11, Intervertebral disc T6-T7, Intervertebral disc T7-T8, Intervertebral disc T8-T9, Intervertebral disc T9-T10, Intra-articular ligament of head of rib (left), Intra-articular ligament of head of rib (right), Posterior sternoclavicular ligament (left), Posterior sternoclavicular ligament (right), Radiate ligament of head of rib (left), Radiate ligament of head of rib (right), Rib 1 (left), Rib 1 (right), Rib 10 (left), Rib 10 (right), Rib 11 (left), Rib 11 (right), Rib 2 (left), Rib 2 (right), Rib 3 (left), Rib 3 (right), Rib 4 (left), Rib 4 (right), Rib 5 (left), Rib 5 (right), Rib 6 (left), Rib 6 (right), Rib 7 (left), Rib 7 (right), Rib 8 (left), Rib 8 (right), Rib 9 (left), Rib 9 (right), Scalenus anterior (left), Scalenus anterior (right), Scalenus medius (left), Sternothyroid (left), Sternothyroid (right), Sternum, T10 vertebra, T8 vertebra, T9 vertebra, Transversus abdominis (right), Transversus thoracis (left), Transversus thoracis (right) |
| Posterior basal segmental bronchus (left) | Innermost intercostal muscles (left), Internal intercostal muscles (left) | — |
| Posterior basal segmental bronchus (right) | Internal intercostal membrane (right), Posterior lateral segment of liver (VII), Rib 10 (right) | — |
| Posterior lateral segment of liver (VII) | Posterior basal segmental bronchus (right), Posterior segment of liver (I) | — |
| Posterior medial segment of liver (VIII) | Medial basal segmental bronchus (right), Middle lobe of lung (right) | — |
| Posterior segment of liver (I) | Anterior lateral segment of liver (VI), Diaphragm, Posterior lateral segment of liver (VII) | — |
| Posterior segmental bronchus (right) | Anterior segmental bronchus (right), Apical segmental bronchus (right), Innermost intercostal muscles (right), Intermediate bronchus (right), Rib 3 (right) | — |
| Renal pelvis (left) | Psoas major (left), Ureter (left) | — |
| Renal pelvis (right) | Suprarenal gland (right) | — |
| Sigmoid colon | Mesocolic taenia | Coccyx, External anal sphincter (left), External anal sphincter (right), Sacrospinous ligament (right), Sacrotuberous ligament (right) |
| Soft palate | Medial pterygoid (left), Medial pterygoid (right), Sphenoid bone, Superior pharyngeal constrictor (left), Superior pharyngeal constrictor (right) | Inferior nasal concha (left), Inferior nasal concha (right) |
| Stomach | Diaphragm, Pancreatic duct, Transversus abdominis (left) | — |
| Sublingual gland (left) | Lower left central incisor (left), Lower left first molar (left), Lower left first premolar (left), Lower left lateral incisor (left) | — |
| Sublingual gland (right) | Lower right central incisor (right), Lower right first molar (right), Lower right first premolar (right) | — |
| Submandibular duct (left) | Lower left second molar (left), Oropharynx | — |
| Submandibular duct (right) | Lower right second molar (right), Oropharynx | — |
| Submandibular gland (left) | Anterior belly of digastric (left), Oropharynx, Tongue | — |
| Submandibular gland (right) | Anterior belly of digastric (right), Oropharynx, Tongue | — |
| Superior lingular segmental bronchus (left) | Sternocostal head of pectoralis major (left) | — |
| Superior lobar bronchus (left) | Inferior lobe of lung (left) | — |
| Superior lobe of lung (left) | Anterior basal segmental bronchus (left), Anteromedial basal segmental bronchus (left), External intercostal muscles (left), Internal intercostal muscles (left), Sternocostal head of pectoralis major (left), Superior segmental bronchus (left) | Costal cartilage of rib 1 (left), Costal cartilage of rib 2 (left), Costal cartilage of rib 3 (left), Costal cartilage of rib 4 (left), Costal cartilage of rib 5 (left), Costoclavicular ligament (left), Posterior sternoclavicular ligament (left), Radiate ligament of head of rib (left), Rib 1 (left), Rib 2 (left), Scalenus anterior (left) |
| Superior lobe of lung (right) | External intercostal muscles (right), Internal intercostal muscles (right), Sternocostal head of pectoralis major (right), Sternum | Costal cartilage of rib 1 (right), Costal cartilage of rib 2 (right), Costal cartilage of rib 3 (right), Costoclavicular ligament (right), Posterior sternoclavicular ligament (right), Rib 1 (right), Scalenus anterior (right), Sternothyroid (right) |
| Superior parathyroid gland (left) | Intervertebral disc C4-C5, Palatopharyngeus (left), Scalenus anterior (left) | — |
| Superior parathyroid gland (right) | Intervertebral disc C4-C5, Palatopharyngeus (right), Scalenus anterior (right) | — |
| Superior segmental bronchus (left) | Superior lobe of lung (left) | — |
| Superior segmental bronchus (right) | Innermost intercostal muscles (right), Internal intercostal membrane (right), Middle lobe of lung (right), Rib 6 (right) | — |
| Suprarenal gland (left) | Psoas major (left) | — |
| Suprarenal gland (right) | Diaphragm, Psoas major (right), Renal pelvis (right) | — |
| Thyroid gland | C5 vertebra, C6 vertebra, Omohyoid (left), Omohyoid (right), Platysma (left), Platysma (right), Sternocleidomastoid (left), Sternocleidomastoid (right) | Lateral crico-arytenoid (left), Lateral crico-arytenoid (right), Posterior crico-arytenoid (left), Posterior crico-arytenoid (right) |
| Tongue | Platysma (left), Platysma (right), Sternohyoid (left), Sternohyoid (right), Submandibular gland (left), Submandibular gland (right) | Lower left first molar (left), Lower left second premolar (left), Lower right first molar (right), Lower right second premolar (right), Posterior belly of digastric (left), Posterior belly of digastric (right), Stylohyoid ligament (left), Stylohyoid ligament (right) |
| Trachea | Inferior parathyroid gland (left), Inferior parathyroid gland (right) | Oblique part of cricothyroid (left), Oblique part of cricothyroid (right) |
| Transverse colon | Ascending colon, Mucosa of stomach | — |
| Ureter (left) | Kidney (left), Renal pelvis (left), Sacrum | — |
| Ureter (right) | Vermiform appendix | — |
| Urinary bladder | Descending colon, Linea alba | Iliococcygeus (left), Iliococcygeus (right), Pubo-analis (left), Pubo-analis (right), Pubococcygeus (left), Pubococcygeus (right) |
| Vermiform appendix | Hip bone (right), Intervertebral disc L5-S1, Ureter (right) | — |

## Lymphatic (`lymph_adjacent_to`): 851 → 589 pairs (265 gone, 3 new)

| Structure | Gone | New |
| --- | --- | --- |
| Anterior axillary nodes (left) | Abdominal part of pectoralis major (left), Clavicular head of pectoralis major (left), Innermost intercostal muscles (left), Internal intercostal muscles (left), Pleura, Rib 3 (left), Sternocostal head of pectoralis major (left) | — |
| Anterior axillary nodes (right) | Abdominal part of pectoralis major (right), Clavicular head of pectoralis major (right), Innermost intercostal muscles (right), Internal intercostal muscles (right), Pleura, Rib 3 (right), Sternocostal head of pectoralis major (right), Superior lobe of lung (right) | — |
| Anterior inferior jugular nodes (left) | Omohyoid (left), Platysma (left), Sternothyroid (left) | — |
| Anterior inferior jugular nodes (right) | Omohyoid (right), Platysma (right), Sternothyroid (right) | — |
| Anterior tibial node (left) | Tibialis anterior (left) | — |
| Anterior tibial node (right) | Tibialis anterior (right) | — |
| Apical axillary nodes (left) | Serratus anterior (left), Teres major (left) | — |
| Apical axillary nodes (right) | Serratus anterior (right), Teres major (right) | — |
| Appendicular nodes | Vermiform appendix | — |
| Brachiocephalic nodes | Sternohyoid (right) | — |
| Central axillary nodes (left) | Serratus anterior (left), Teres major (left) | — |
| Central axillary nodes (right) | Serratus anterior (right), Teres major (right) | — |
| Central superior mesenteric nodes | Pancreas | — |
| Coeliac nodes | Intermediate lumbar nodes | — |
| Cubital nodes (left) | Belly of palmaris longus (left) | — |
| Cubital nodes (right) | Belly of palmaris longus (right) | — |
| Deep popliteal nodes (left) | Femur (left), Medial head of gastrocnemius (left), Plantaris (left), Semimembranosus (left) | — |
| Deep popliteal nodes (right) | Femur (right), Medial head of gastrocnemius (right), Plantaris (right), Semimembranosus (right) | — |
| Inferior deep lateral cervical nodes (right) | Pleura, Superior lobe of lung (right) | — |
| Inferior diaphragmatic nodes | Inferior lobe of lung (right), Left posterior lateral segment of liver (II), Pleura | — |
| Inferior epigastric nodes (left) | Rectus abdominis (left) | — |
| Inferior epigastric nodes (right) | Rectus abdominis (right) | — |
| Inferior gluteal nodes (left) | Ureter (left) | — |
| Inferior gluteal nodes (right) | Sigmoid colon | — |
| Inferior pancreatic nodes | Kidney (left) | — |
| Inferior tracheobronchial nodes | Superior lobar bronchus (right) | — |
| Infra-auricular nodes (left) | Deep part of masseter (left), Lateral temporomandibular ligament (left) | — |
| Infra-auricular nodes (right) | Deep part of masseter (right), Lateral temporomandibular ligament (right) | — |
| Infraclavicular nodes (left) | External intercostal muscles (left), Pleura, Rib 2 (left), Serratus anterior (left) | — |
| Infraclavicular nodes (right) | External intercostal muscles (right), Pleura, Rib 2 (right), Serratus anterior (right) | — |
| Intercostal nodes (left) | Intervertebral disc T12-L1, Psoas major (left), Rib 12 (left), Rib 3 (left), Superior lobe of lung (left) | — |
| Intercostal nodes (right) | Intervertebral disc T12-L1, Psoas major (right), Rib 12 (right), Rib 3 (right), Superior lobe of lung (right) | — |
| Intermediate common iliac nodes | Anterior longitudinal ligament | — |
| Intermediate external iliac nodes (left) | Jejunum | — |
| Intermediate lumbar nodes | Coeliac nodes, Pancreas | — |
| Interpectoral nodes (left) | External intercostal muscles (left), Internal intercostal muscles (left), Pleura, Rib 4 (left) | — |
| Interpectoral nodes (right) | External intercostal muscles (right), Internal intercostal muscles (right), Rib 4 (right) | — |
| Intrapulmonary nodes | Diaphragm, Inferior lobe of lung (left), Inferior lobe of lung (right), Middle lobar bronchus (right), Pleura, Superior lobe of lung (left), Superior lobe of lung (right) | Anteromedial basal segmental bronchus (left), Superior lobar bronchus (right) |
| Jugulodigastric node (left) | Sternocleidomastoid (left), Stylohyoid (left) | — |
| Jugulodigastric node (right) | Sternocleidomastoid (right), Stylohyoid (right) | — |
| Juxta-intestinal mesenteric nodes | Transversus abdominis (left) | — |
| Juxta-oesophageal nodes | Inferior lobe of lung (right), Longus colli (left), Main bronchus (left), Main bronchus (right), Pleura, T4 vertebra, Trachea | — |
| Lateral aortic nodes | Diaphragm, Pancreas, Pancreatic duct | — |
| Lateral axillary nodes (left) | Coracobrachialis (left), Latissimus dorsi (left) | — |
| Lateral axillary nodes (right) | Coracobrachialis (right), Latissimus dorsi (right) | — |
| Lateral caval nodes | Diaphragm | — |
| Lateral common iliac nodes | Anterior longitudinal ligament, Psoas major (left) | — |
| Lateral lacunar node (left) | Hip bone (left), Psoas major (left) | — |
| Lateral lacunar node (right) | Hip bone (right), Psoas major (right) | — |
| Lateral pericardial nodes | Superior lobe of lung (right) | — |
| Lateral sacral nodes (left) | Descending colon, Gluteus maximus (left), Iliocostalis lumborum (left), Posterior sacro-iliac ligament (left), Rotatores (left), Sigmoid colon | — |
| Lateral sacral nodes (right) | Gluteus maximus (right), Iliocostalis lumborum (right), Posterior sacro-iliac ligament (right), Rotatores (right), Sigmoid colon | — |
| Lateral superior jugular node (left) | Longus capitis (left), Stylohyoid (left), Thyroid gland | — |
| Lateral superior jugular node (right) | Longus capitis (right), Stylohyoid (right), Thyroid gland | — |
| Lateral vesical nodes (left) | Hip bone (left), Obturator externus (left), Obturator internus (left) | — |
| Lateral vesical nodes (right) | Obturator externus (right), Obturator internus (right) | — |
| Lobe of thymus (left) | Sternocostal head of pectoralis major (left), Sternum, Superior lobe of lung (left), Transversus thoracis (left) | — |
| Mandibular node (left) | Bucinator (left), Lower left canine (left), Lower left second premolar (left), Oropharynx | — |
| Mandibular node (right) | Bucinator (right), Lower right canine (right), Lower right second premolar (right), Oropharynx | — |
| Medial external iliac nodes (left) | Intervertebral disc L5-S1, Jejunum, L5 vertebra | — |
| Medial external iliac nodes (right) | Intervertebral disc L5-S1, L5 vertebra, Vermiform appendix | — |
| Nasolabial node (left) | Levator anguli oris (left), Levator nasolabialis (left), Orbital part of orbicularis oculi (left) | — |
| Nasolabial node (right) | Levator anguli oris (right), Levator nasolabialis (right), Orbital part of orbicularis oculi (right) | — |
| Node of arch of azygos vein | Intermediate bronchus (right), Main bronchus (left), Pleura, Superior lobar bronchus (right), Trachea | — |
| Palatine tonsil (left) | Mandible | — |
| Palatine tonsil (right) | Mandible | — |
| Paracolic superior mesenteric nodes | Free taenia, Psoas major (right) | — |
| Pararectal nodes | Iliococcygeus (left), Iliococcygeus (right), Pubococcygeus (right) | — |
| Parasternal nodes (left) | External intercostal membrane (left), Rectus abdominis (left), Sternocostal head of pectoralis major (left) | — |
| Parasternal nodes (right) | External intercostal membrane (right), Rectus abdominis (right), Sternocostal head of pectoralis major (right) | — |
| Paratracheal cervical nodes | Oesophagus, Sternothyroid (left), Sternothyroid (right) | — |
| Paratracheal thoracic nodes | Main bronchus (left), Oesophagus | — |
| Posterior axillary nodes (left) | Clavicular head of pectoralis major (left), Clavicular part of deltoid (left), Inferior glenohumeral ligament (left), Sternocostal head of pectoralis major (left), Subscapularis (left) | — |
| Posterior axillary nodes (right) | Clavicular head of pectoralis major (right), Clavicular part of deltoid (right), Inferior glenohumeral ligament (right), Sternocostal head of pectoralis major (right), Subscapularis (right) | — |
| Posterior tibial node (left) | Tibialis posterior (left) | — |
| Posterior tibial node (right) | Tibialis posterior (right) | — |
| Pre-auricular nodes (left) | Temporoparietalis (left) | — |
| Pre-auricular nodes (right) | Temporoparietalis (right) | — |
| Precaecal nodes | Jejunum | — |
| Precaval nodes | Pancreatic duct, Superior pancreatic nodes | — |
| Prepericardial nodes | Sternum | — |
| Pretracheal nodes (left) | Sternocleidomastoid (left) | — |
| Pretracheal nodes (right) | Sternocleidomastoid (right) | — |
| Prevertebral nodes | Diaphragm, Inferior lobe of lung (right), T10 vertebra, Trachea | — |
| Prevesical nodes | Interpubic disc | — |
| Retro-aortic nodes | Diaphragm, Intervertebral disc T11-T12 | — |
| Retrocaecal nodes | Meso-appendix, Psoas major (right) | — |
| Retrocaval nodes | L1 vertebra | — |
| Retropharyngeal nodes (left) | Medial pterygoid (left) | — |
| Retropharyngeal nodes (right) | Medial pterygoid (right) | — |
| Spleen | Diaphragm, Transversus abdominis (left) | Suprarenal gland (left) |
| Submandibular nodes (left) | Geniohyoid (left), Mandible | — |
| Submandibular nodes (right) | Geniohyoid (right), Mandible, Platysma (left), Submandibular duct (right) | — |
| Submental nodes (left) | Mentalis (left), Mylohyoid (left) | — |
| Submental nodes (right) | Mentalis (right), Mylohyoid (right) | — |
| Superficial lateral cervical nodes (left) | Ascending part of trapezius (left), Scalenus posterior (left) | — |
| Superficial lateral cervical nodes (right) | Ascending part of trapezius (right), Scalenus posterior (right) | — |
| Superficial parotid nodes (left) | Mandible, Posterior belly of digastric (left), Sternocleidomastoid (left), Superficial part of masseter (left) | — |
| Superficial parotid nodes (right) | Mandible, Posterior belly of digastric (right), Sternocleidomastoid (right), Superficial part of masseter (right) | — |
| Superficial popliteal nodes (left) | Plantaris (left), Semimembranosus (left) | — |
| Superficial popliteal nodes (right) | Plantaris (right), Semimembranosus (right) | — |
| Superior diaphragmatic nodes | Inferior lobe of lung (right) | — |
| Superior gluteal nodes (left) | Psoas major (left) | — |
| Superior gluteal nodes (right) | Psoas major (right), Ureter (right) | — |
| Superior pancreatic nodes | Duodenum, Precaval nodes | — |
| Superior tracheobronchial nodes | Main bronchus (left) | — |
| Supraclavicular nodes (left) | Sternocleidomastoid (left) | — |
| Supraclavicular nodes (right) | Sternocleidomastoid (right) | — |
| Thyroid nodes (left) | External part of thyro-arytenoid (left), Omohyoid (left), Sternocleidomastoid (left) | — |
| Thyroid nodes (right) | External part of thyro-arytenoid (right), Omohyoid (right), Sternocleidomastoid (right) | — |

## Heart (`heart_adjacent_to`): 133 → 140 pairs (23 gone, 30 new)

| Structure | Gone | New |
| --- | --- | --- |
| Anterior papillary muscle of right ventricle | Diaphragm, Pleura, Superior lobe of lung (left) | — |
| Anterior semilunar leaflet of pulmonary valve | Left atrium, Sternocostal head of pectoralis major (left), Superior lobe of lung (left), Transversus thoracis (left) | — |
| Inferior leaflet of right atrioventricular valve | Diaphragm, Right atrium | — |
| Inferior papillary muscle of left ventricle | Inferior lobe of lung (left), Superior lobe of lung (left) | — |
| Left atrium | Anterior semilunar leaflet of pulmonary valve | Anterior vein of lung (left), Circumflex artery of heart, Coronary sinus, Inferior lobar bronchus (left), Intermediate bronchus (right), Juxta-oesophageal nodes, Left coronary artery, Lingular vein of lung (left), Medial vein of lung (right), Prevertebral nodes, Pulmonary artery (right), Pulmonary trunk, Superior lobar artery of lung (right) |
| Left coronary leaflet | Left semilunar leaflet of pulmonary valve | — |
| Left semilunar leaflet of pulmonary valve | Left coronary leaflet | — |
| Left ventricle | Left posterior lateral segment of liver (II), Septal leaflet of right atrioventricular valve | Anterior interventricular artery, Inferior lingular vein of lung (left), Inferior vein of left ventricle, Right inferolateral branch of right coronary artery, Superior lingular vein of lung (left) |
| Posterior leaflet of left atrioventricular valve | Coronary sinus, Pleura | — |
| Right atrium | Inferior leaflet of right atrioventricular valve, Right semilunar leaflet of pulmonary valve | Anterior vein of lung (right), Coronary sinus, Inferior diaphragmatic nodes, Lateral pericardial nodes, Lobe of thymus (right), Middle lobar bronchus (right), Superior diaphragmatic nodes, Superior lobar artery of lung (right), Superior pulmonary vein (right) |
| Right semilunar leaflet of pulmonary valve | Pleura, Right atrium, Right coronary artery, Superior lobe of lung (left), Transversus thoracis (left) | — |
| Right ventricle | Middle lobe of lung (right), Transversus thoracis (left) | Coronary sinus, Left coronary artery, Lobe of thymus (right) |
| Septal leaflet of right atrioventricular valve | Left ventricle | — |
