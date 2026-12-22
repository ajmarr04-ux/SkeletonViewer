// The nervous system's minimal front matter schema (M24 ET): enough for the
// validator and the compiler to read a file once M25 writes one; M25 replaces
// it with the fields of SPEC-nervous.md §5.4.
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
