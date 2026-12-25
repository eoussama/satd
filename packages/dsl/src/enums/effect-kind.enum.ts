/**
 * @description
 * What a write-back can change in a sheet beyond what it was asked for
 */
export const ESheetEffectKind = {
  /**
   * @description
   * A named value or arithmetic was replaced by the value itself, so the place no longer follows the name
   */
  DETACHED: "detached",

  /**
   * @description
   * A declaration that no edit named was added or rewritten, so that a TextDraw stays as it was:
   * its id, a place, or a look its group gave it
   */
  ADJUSTED: "adjusted",
} as const;

export type TSheetEffectKind = (typeof ESheetEffectKind)[keyof typeof ESheetEffectKind];
