# M26 FJ: the bench gate (D7)

**Closed 2026-12-25: every link runs at its display's rate, so the desktop budget is 3.5 M (D7).** The low detail stays as built.

| Link | Device | Median / 5th pct fps | Draw calls | Triangles |
| --- | --- | ---: | ---: | ---: |
| 1. Every layer, high | PC (75 Hz) | 75.2 / 74.1 | 12 | 3,323,380 |
| 2. The same, section | PC | 75.2 / 73.5 | 12 | 3,323,380 |
| 3. Brain in section | iPhone (60 Hz) | 58.8 / 58.8 | 2 | 191,822 |
| 4. Head, every layer | iPhone | 58.8 / 58.8 | 10 | 421,717 |
| 5. Vessels and nerves, left upper limb | iPhone | 58.8 / 58.8 | 4 | 62,163 |

| Load | PC, low / high shown | iPhone |
| --- | ---: | ---: |
| L1. The brain layer in the head | 397 / 526 ms | 722 ms |
| L2. Every layer, whole body | 343 / 481 ms | 693 ms |

The figures are the user's, from the live `/m26/` after #51 was merged (`35136de`).

## What to do

On each device, open each link, wait for the orbit to finish (about 10 s after the models load), and copy the panel: **median FPS, 5th percentile FPS, draw calls, triangles, LOD** (a screenshot is fine). Run each once, and again if the first looks noisy. Labels off.

On the PC:
1. Every layer solid at high, nothing capped: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?bench&budget=3500000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on,n:on,e:on
2. The same with a transverse section: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?bench&budget=3500000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on,n:on,e:on&cut=t:0.5

On the iPhone:

3. The brain cut down the middle, in the head, bones ghosted: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?bench&layers=b:ghost,c:off,l:off,m:off,o:off,p:off,y:off,h:off,r:off,v:off,n:off,e:on&reg=head&lod=low&cut=s:0.5
4. The head with every layer: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?bench&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on,n:on,e:on&reg=head&lod=low
5. Vessels and nerves in the left upper limb: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?bench&layers=b:off,c:off,l:off,m:ghost,o:off,p:off,y:off,h:off,r:on,v:on,n:on,e:off&reg=upper_limb_left&lod=low

Load times, on both devices (no orbit; read each layer's line, "low shown … s after turned on"):
- L1. The brain, spinal cord, eye and ear in the head: https://ajmarr04-ux.github.io/SkeletonViewer/m26/?debug&layers=b:on,c:off,l:off,m:off,o:off,p:off,y:off,h:off,r:off,v:off,n:off,e:on&reg=head
- L2. Every layer, whole body (PC only; on the phone it is over the budget by design, but the times can still be read): https://ajmarr04-ux.github.io/SkeletonViewer/m26/?debug&budget=3500000&layers=b:on,c:on,l:on,m:on,o:on,p:on,y:on,h:on,r:on,v:on,n:on,e:on

## What the figures decide

- **The desktop budget (D7).** If the PC holds its display's rate on 1 and 2 (median at the rate, 5th percentile at least 90 % of it, as in M19 and M21), it rises from 3.0 M to **3.5 M**. Otherwise it stays, and the governor goes on drawing the muscles at low while everything is On.
- **The phone.** If 3, 4 or 5 misses the display's rate, the low detail of the brain or the nerves is reduced before anything else.
- **Load:** each layer within 3 s on the PC and 5 s on the iPhone.

## Measured in the container

One run each with software rendering, so the frame rates only compare builds on this machine and say nothing about a real device. Triangles and draw calls are exact.

| Link | Triangles | Draw calls | Median / 5th pct fps |
| --- | ---: | ---: | ---: |
| 1. Every layer, high | 3,323,380 | 12 | 1.4 / 0.9 |
| 2. The same, section | 3,323,380 | 12 | 0.6 / 0.5 |
| 3. Brain in section, head, low | 191,822 | 2 | 3.4 / 2.2 |
| 4. Head, every layer, low | 421,717 (phone budget 450,000) | 10 | 4.6 / 3.1 |
| 5. Vessels and nerves, left upper limb, low | 62,163 | 4 | 11.5 / 8.7 |

Load, unthrottled: the brain layer in the head shows 2.6 s after it is turned on; with every layer On, each layer shows after 2.7 to 4.0 s, the brain last.

## Worst-case draw calls: 17, under the limit of 20

`tests/e2e/worstcase.spec.ts`, every layer On at low with a transverse section:

| View | Draw calls |
| --- | ---: |
| Nothing selected (brain On, or ghosted) | 12 |
| Muscle at tier 2 with antagonists (brain On, or ghosted) | 17 |
| Thoracic aorta at tier 2 | 17 |
| All the anterior spinal roots at tier 2 | 17 |
| Facial nerve at tier 2, brain ghosted | 17 |
| Sciatic nerve at tier 2, brain ghosted | 15 |
| Heart selected; cord's dura selected | 14 |

A muscle and a nerve can't both be selected, so the spec's worst case is measured as two views.
