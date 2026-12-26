/**
 * @description
 * What can be wrong with where a TextDraw is clicked that the model package does not know, each named after what it is.
 * The model tells of a TextDraw that leaves a player nothing to click.
 */
export const EClickIssue = {

  /**
   * @description
   * A click far beside the TextDraw counts as one on it, for a text size that was never set
   */
  BOUNDLESS: "click-boundless",
} as const;

export type TClickIssue = (typeof EClickIssue)[keyof typeof EClickIssue];
