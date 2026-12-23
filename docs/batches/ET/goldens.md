# M24 ET: what the goldens gain and change

Compared in full (every key), the app now against `tests/golden/*.json`. Approved by the user and written on 2026-12-22.

| Golden | New entries | Existing entries that change |
| --- | --- | --- |
| tiers | 311 (one per nerve, both tiers empty until M25) | none |
| panels | 311 (name, type line, "Not written yet"; 42 with the drawn note, 14 with the no-model note) | none |
| tree | 640 (the Nerves root, its 8 groups, a row per nerve) | 14 top rows: only the count of rows beside them (12 → 13) |
| regions | 311 (one per nerve: its regions; empty for the 14 with no model) | 53: only a `nerves` list added; no existing member added, removed or moved |
| urls | 0 | 40: only `nerves: off` added to the layer states; every address is the same |
| search | 0 | 2, below |

**Search:**
- "pelvis": the two pelvic splanchnic nerves are added at the end.
- "scapula": the golden keeps the first ten results. The dorsal scapular nerve (left and right) takes places nine and ten; the inferior transverse scapular ligament (left and right) moves from nine and ten to eleven and twelve, still in the list the app shows.
