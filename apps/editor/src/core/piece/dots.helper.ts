import type { TPieceGroup } from "@satd/prefab";

import { EPieceSetting } from "@satd/model";
import { getMostThickness } from "@satd/piece";
import { getShared, isMixed } from "../properties/mixed.helper.ts";
import { formatNumber } from "../properties/number.helper.ts";



/**
 * @description
 * With how many decimals the thickness is said that dots have
 */
const DECIMALS = 1;

/**
 * @description
 * Read how thick the dots of a ring are where that is less than it is set to
 *
 * @param group - Its group
 * @returns The thickness as it is said, or null where they are as thick as it is set to, and for a ring without gaps
 */
function readThin(group: TPieceGroup): string | null {
  const { piece } = group;
  const most = getMostThickness(piece);
  const said = most === null ? Number.POSITIVE_INFINITY : Number(most.toFixed(DECIMALS));

  return said < Number(piece.values[EPieceSetting.THICKNESS]) ? formatNumber(said) : null;
}

/**
 * @description
 * Tell why the dots of rings are thinner than what they are set to: a gap stays between them, however thick they are to be
 *
 * @param pieces - The groups of what is ready-made
 * @returns What to say of it, or null where they are as thick as they are set to
 */
export function explainThin(pieces: ReadonlyArray<TPieceGroup>): string | null {
  const most = getShared(pieces, readThin);
  const dots = getShared(pieces, ({ piece }) => piece.values[EPieceSetting.DOTS] ?? "");

  if (most === null) {
    return null;
  }

  return isMixed(most) || isMixed(dots)
    ? "The dots of some are thinner than that, so that a gap stays between them."
    : `At most ${most} with ${dots} dots, so that a gap stays between them.`;
}
