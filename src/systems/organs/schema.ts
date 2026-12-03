// The organs system's minimal front matter schema (M16 plan decision 1): enough
// for the validator and the compiler to read a file once M17 writes one; M17
// replaces it with the spec §8 fields. No content files exist in M16.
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
