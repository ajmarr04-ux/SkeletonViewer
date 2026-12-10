// The lymphatic system's minimal front matter schema (M20 DS): enough for the
// validator and the compiler to read a file once DU writes one; DT replaces it
// with the spec §6 fields (brief entries for the lymph nodes).
import { z } from "zod";
import { side, snake, text } from "../../content/softFields";

export const placeholderSchema = (kinds: readonly [string, ...string[]]) =>
  z.strictObject({
    id: snake,
    kind: z.enum(kinds),
    name: text,
    latin: text.nullable(),
    commonName: text.nullable().optional(),
    side,
    reviewed: z.boolean(),
  });

export const PLACEHOLDER_WORDS = { min: 40, max: 80 } as const;
