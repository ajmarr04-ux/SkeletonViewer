# M26 FG: what the goldens gain and change

Compared in full (every key), the app now against `tests/golden/*.json`. **Not written yet: waiting for the user's approval.**

| Golden | New entries | Existing entries that change |
| --- | --- | --- |
| tiers | 345 (one per structure, both tiers empty until M27) | none |
| panels | 345 (name, type line, "Not written yet") | none |
| tree | 708 (the root "Brain, spinal cord and senses", its 8 groups, a row per structure) | 13 top rows: only the count of rows beside them (13 → 14); the two row lists gain the new rows, the old ones in the same order |
| regions | 345 (one per structure: its regions) | 9 (head, cranial cavity, ear, face, orbit, neck, posterior neck, back, vertebral canal): only a `neuraxis` list added; no existing member added, removed or moved |
| urls | 0 | 40: only `neuraxis: off` added to the layer states; every address is the same |
| search | 0 | none |

No existing bone, muscle, organ, vessel or nerve changes its tiers, panel, regions or address. The nerves with no model that take their region from a neighbour didn't move either: their links to the brain are made in FI.
