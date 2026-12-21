// The Tab cursor's tree walk (SPEC-circulatory §8.4, M22 EK): `{` goes one
// step up a structure's branching tree, `}` to its first child. A kind names
// the step names up (`treeWalk.up`: an edge type ID forward, or an inverse
// label backward), and down is each one flipped, in the same order
// (`treeWalkSteps` in the registry). Pure: the caller passes the graph's
// neighbours and what is shown.

/**
 * Where a step goes: along the first step name with any neighbour, the first neighbour shown (`shown`), else
 * `notShown` names the first neighbour (it exists but isn't drawn). Both null: no structure that way.
 */
export function walkTarget(id: string, steps: readonly string[], neighbours: (id: string, name: string) => readonly string[], shown: (id: string) => boolean): { target: string | null; notShown: string | null } {
  for (const name of steps) {
    const next = neighbours(id, name).filter((n) => n !== id);
    if (next.length === 0) continue;
    return { target: next.find(shown) ?? null, notShown: next.find(shown) === undefined ? next[0]! : null };
  }
  return { target: null, notShown: null };
}

/** The announcement (§8.4): "Up: Subclavian artery, left. 12 of 300." and the cases where it can't move. */
export function walkAnnouncement(dir: "up" | "down", r: { target: string | null; notShown: string | null }, name: (id: string) => string, place: string): string {
  if (r.target !== null) return `${dir === "up" ? "Up" : "Down"}: ${name(r.target)}. ${place}`;
  if (r.notShown !== null) return `${name(r.notShown)} isn't shown.`;
  return dir === "up" ? "Nothing above it." : "No branches.";
}
