/**
 * @description
 * The servers Pawn code is written for. Both serve the same client, with different includes.
 */
export const EPawnTarget = {
  /**
   * @description
   * SA-MP 0.3.7 and its includes: the Color spellings, plain numbers for fonts and alignments, 1 and 0 for
   * switches, and no native that only open.mp has
   */
  SAMP: "samp",

  /**
   * @description
   * open.mp and its standard library: the Colour spellings, named fonts and alignments, true and false.
   * Code written this way compiles without a warning in every mode of the library, strict tags included.
   */
  OPEN_MP: "open.mp",
} as const;

export type TPawnTarget = (typeof EPawnTarget)[keyof typeof EPawnTarget];
