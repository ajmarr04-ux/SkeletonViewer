# M26 FI: neighbours and links in the brain layer

## 1. The distance was wrong for the brain, not the share

The other systems count two structures as neighbours when 5 % of one lies within 4 mm of the other. The spec asked for a report if any structure passes 20 neighbours, and for a stricter share. A stricter share doesn't help: the cord is about 10 mm wide, so at 4 mm everything in it is near everything else.

| Distance and share | Pairs | Structures with more than 20 | Most |
| --- | ---: | ---: | --- |
| 4 mm, 5 % (the other systems) | 2,418 | 56 | 78 |
| 4 mm, 25 % | 1,493 | 31 | 76 |
| 2 mm, 10 % | 1,323 | 11 | 77 |
| **1 mm, 10 % (chosen)** | **893** | **5** | **70** |
| 1 mm, 25 % | 493 | 2 | 62 |

(Counts by the same targets as below; the chosen row is after the hand removals.) At 25 % and 1 mm, 51 structures lose every neighbour.

The five left over really do touch that many: the white matter of each hemisphere (70: every fold lies on it), the pons (24), the white matter of the cord (23) and its lateral fasciculus proprius (21).

**Measured against:** the layer itself (817 pairs), the bones (52), the nerves' ganglia (6) and the seven eye muscles a side (18). 18 eye-muscle pairs were taken out by hand, with the reason: the muscle meets the choroid or ciliary body only through the white of the eye.

## 2. Checks against textbook relations

26 of 31 checks are found (`assets/build/REPORT-adjacency-nervous.md`). Missing, and not forced (QUESTIONS 233):

- **Pons and the bone in front of it:** a hair under 10 %.
- **Lacrimal gland and frontal bone** (both sides): 5 %.
- **Choroid and sclera** (both sides): the model leaves a gap of about 1 mm.

Six nuclei have no neighbour (the facial motor, abducens and vestibular nuclei): they lie inside the pons or medulla and touch only it, and a part's own division isn't counted.

## 3. Links

- `part_of_division`: 280 parts, each to its division, from the ID table.
- `emerges_from`: the 27 nerves that waited now link to the midbrain, pons, medulla, spinal cord or retina. `content/nerves/awaiting.json` is gone. The snapshots this changes are in `goldens.md`.

These reach the panels of the brain's own structures in M27, with their content.

## 4. The right retina

Now the left one's mirror image (QUESTIONS 229). It sits inside the choroid as the left does.

![From behind: the choroids (top), then the retinas under them](eyes.jpg)

## 5. One colour pair

The trigeminal ganglion is drawn in the nerves' yellow and lies on the pons. Their hues differ well, but their lightness hardly does. No brainstem colour fixes that without breaking the rule against the cortex beside it, so the pair is allowed by name in `content/neuraxis/colours.json` and no approved colour changes (QUESTIONS 234).
