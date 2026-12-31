import type { TPieceValues } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { createDocument, EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { describe, expect, it } from "vitest";

import { putPiece } from "../../test/pieces.ts";
import { explainThin } from "./dots.helper.ts";



/**
 * @description
 * Make a ring
 *
 * @param values - What of its settings is not as it starts
 * @returns Its group
 */
function ring(values: TPieceValues = {}): TPieceGroup {
  return putPiece(createDocument({ name: "Shop" }), EPieceKind.RADIAL, values).groups.find(isPiece)!;
}

describe("the thickness of the dots of a ring", () => {
  it("should be told where a gap between them leaves less than it is set to, with the number there is", () => {
    expect(explainThin([ring()])).toBe("At most 4.9 with 24 dots, so that a gap stays between them.");
    expect(explainThin([ring({ dots: 40 })])).toBe("At most 3.1 with 40 dots, so that a gap stays between them.");
  });

  it("should be nothing to speak of where they are as thick as it is set to, and where there are no gaps", () => {
    expect([ring({ thickness: 4.9 }), ring({ thickness: 2 }), ring({ dots: 8 }), ring({ dots: "smooth" })].map(group => explainThin([group]))).toEqual([null, null, null, null]);
  });

  it("should be told once of several, by the number where all of them have it", () => {
    expect(explainThin([ring(), ring({ full: 3 })])).toBe("At most 4.9 with 24 dots, so that a gap stays between them.");
    expect(explainThin([ring(), ring({ dots: "smooth" })])).toBe("The dots of some are thinner than that, so that a gap stays between them.");
    expect(explainThin([ring(), ring({ dots: 40 })])).toBe("The dots of some are thinner than that, so that a gap stays between them.");
  });
});
