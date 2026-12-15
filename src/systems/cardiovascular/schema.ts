// The cardiovascular system's minimal front matter schema (M21 DY): enough for
// the validator and the compiler to read a file once M22 writes one; M22
// replaces it with the spec §6.2 fields.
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
