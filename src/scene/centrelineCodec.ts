// Centreline samples, packed for the browser (SPEC-circulatory.md §8; M22 EK).
// The Blender build writes every curve-built structure's centreline (one list
// of samples per spline, every 5 mm plus the ends; `centrelines-<layer>.json`
// beside the manifest, M21 DW). Picking, hover and labels need them at run
// time, so each layer's file is packed into its own lazy chunk: positions in
// 0.1 mm units, a spline's first sample as three int16, every next one as three
// int8 steps (a 5 mm step is 50 units), with an escape (-128, then an int16)
// for a step that doesn't fit. Steps are taken between the rounded positions,
// so no error builds up along a spline. Pure: the Vite plugin encodes, the app
// decodes, Vitest checks the round trip.

/** Positions are stored in units of 0.1 mm (int16 covers ±3.27 m). */
export const CENTRELINE_UNIT_M = 1e-4;
const ESCAPE = -128;

/** A layer's centrelines as the plugin ships them. */
export type PackedCentrelines = {
  /** Structure IDs, in the order of `splines`. */
  ids: string[];
  /** Per structure, the sample count of each spline. */
  splines: number[][];
  /** The packed samples, base64. */
  data: string;
};

/** One structure's centreline: each spline's samples as x, y, z triples (metres, glTF world space). */
export type Centreline = Float32Array[];

const q = (m: number): number => {
  const u = Math.round(m / CENTRELINE_UNIT_M);
  if (u < -32768 || u > 32767) throw new Error(`centreline sample ${m} m is outside the int16 range`);
  return u;
};

/** Pack `{ id: [[[x, y, z], …] per spline] }` (structures in ID order). */
export function packCentrelines(structures: Record<string, readonly (readonly (readonly [number, number, number])[])[]>): PackedCentrelines {
  const ids = Object.keys(structures).sort();
  const bytes: number[] = [];
  const int16 = (v: number) => bytes.push(v & 0xff, (v >> 8) & 0xff);
  const splines: number[][] = [];
  for (const id of ids) {
    const counts: number[] = [];
    for (const spline of structures[id]!) {
      counts.push(spline.length);
      let prev: [number, number, number] | null = null;
      for (const p of spline) {
        const cur: [number, number, number] = [q(p[0]), q(p[1]), q(p[2])];
        if (prev === null) cur.forEach(int16);
        else
          for (let k = 0; k < 3; k++) {
            const d = cur[k]! - prev[k]!;
            if (d > ESCAPE && d <= 127) bytes.push(d & 0xff);
            else {
              bytes.push(ESCAPE & 0xff);
              int16(cur[k]!);
            }
          }
        prev = cur;
      }
    }
    splines.push(counts);
  }
  return { ids, splines, data: toBase64(Uint8Array.from(bytes)) };
}

/** Unpack into each structure's splines. */
export function unpackCentrelines(packed: PackedCentrelines): Map<string, Centreline> {
  const b = fromBase64(packed.data);
  const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let at = 0;
  const int16 = () => {
    const v = view.getInt16(at, true);
    at += 2;
    return v;
  };
  const out = new Map<string, Centreline>();
  packed.ids.forEach((id, i) => {
    const lines: Float32Array[] = [];
    for (const n of packed.splines[i]!) {
      const pts = new Float32Array(n * 3);
      const cur = [0, 0, 0];
      for (let j = 0; j < n; j++) {
        for (let k = 0; k < 3; k++) {
          if (j === 0) cur[k] = int16();
          else {
            const d = view.getInt8(at++);
            cur[k] = d === ESCAPE ? int16() : cur[k]! + d;
          }
          pts[j * 3 + k] = cur[k]! * CENTRELINE_UNIT_M;
        }
      }
      lines.push(pts);
    }
    out.set(id, lines);
  });
  if (at !== b.byteLength) throw new Error(`centrelines: ${b.byteLength - at} bytes left over`);
  return out;
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(data: string): Uint8Array {
  const s = atob(data);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}
