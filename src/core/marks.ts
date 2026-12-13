/**
 * The frame of the families of marks (ADR 0009): every family draws its candidates, an order
 * puts them nearest to the source image first, and the first four of different families are
 * the mark proposals. The order comes from the model; without one, candidates keep the order
 * of their declaration, which serves the tests and the development page only (ADR 0007).
 */

/**
 * The families of marks, in their order of declaration. Strokes, inline and cut-out are
 * provisional: today's treatments, kept until the families that replace them are drawn (#37).
 */
export const MARK_FAMILIES = [
  'interlaced-initials',
  'joined-initials',
  'initial-in-hollow',
  'name-stacked',
  'name-in-band',
  'concentric-arcs',
  'blocks-of-primitives',
  'containers',
  'mirror',
  'tiling',
  'rotation',
  'counter-form',
  'cropping',
  'hatching',
  'shrinking-scales',
  'strokes',
  'inline',
  'cut-out',
  'initial-in-pixels',
] as const;

export type MarkFamily = (typeof MARK_FAMILIES)[number];

/** How many mark proposals are offered, at most: fewer when fewer families can draw the brand name. */
export const MARK_PROPOSAL_COUNT = 4;

/** What names a candidate: its family, and its variant within the family, null for a family that draws only one. */
export interface MarkIdentity {
  family: MarkFamily;
  variant: string | null;
}

/** The number of copies of its character a mark holds: one is a monogram; three or four, turned around a centre, a shape with no letter. */
export type Repetition = 1 | 3 | 4;

/** One candidate mark, drawn in the colours of the kept palette. */
export interface Mark extends MarkIdentity {
  /**
   * The mark as a standalone SVG document, square. It is drawn to sit on the background of the
   * palette: nothing is painted behind it, but some families paint in that background colour
   * inside their shapes.
   */
  svg: string;
  /** The colour of the part that carries the mark's reading, legible on the background; any other colour is ornament. */
  mainColour: string;
  /** The character of the brand name the mark draws, or null when the name holds none it can draw. */
  character: string | null;
  /** Whether the mark holds the whole brand name: it is then the logo on its own, with no name set beside it. */
  holdsName: boolean;
  repetition: Repetition;
}

/** A candidate as the developer's instruments name it: its family, then its variant when it has one. */
export function markName({ family, variant }: MarkIdentity): string {
  return variant === null ? family : `${family} (${variant})`;
}

/** Whether two identities name the same candidate. */
export function isSameMark(one: MarkIdentity, other: MarkIdentity): boolean {
  return one.family === other.family && one.variant === other.variant;
}

/**
 * The candidates in the given order. A candidate the order does not name follows those it
 * does, in declaration order; what the order names and no candidate is, it passes over.
 */
export function inOrder(candidates: readonly Mark[], order: readonly MarkIdentity[] = []): Mark[] {
  const ordered = order.flatMap((identity) => candidates.find((candidate) => isSameMark(candidate, identity)) ?? []);
  const unique = ordered.filter((mark, rank) => ordered.indexOf(mark) === rank);
  return [...unique, ...candidates.filter((candidate) => !unique.includes(candidate))];
}

/**
 * The mark proposals: the first candidates of the order that come from different families, four
 * at most. Until the model gives an order (#42), every candidate is proposed, so that the visitor
 * sees every family: the author's decision of 2026-12-12, while the families are drawn.
 */
export function proposeMarks(ordered: readonly Mark[], ranked = true): Mark[] {
  if (!ranked) return [...ordered];
  const proposals: Mark[] = [];
  for (const candidate of ordered) {
    if (proposals.length === MARK_PROPOSAL_COUNT) break;
    if (!proposals.some(({ family }) => family === candidate.family)) proposals.push(candidate);
  }
  return proposals;
}

/** The kept mark: the proposal the identity names, or the first proposal when it names none. */
export function findKeptMark(proposals: readonly Mark[], identity: MarkIdentity | undefined): Mark {
  return (identity && proposals.find((proposal) => isSameMark(proposal, identity))) || proposals[0]!;
}
