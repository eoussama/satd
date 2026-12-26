/**
 * @description
 * What is good to know of a sprite that the model package does not tell, each named after what it is
 */
export const ESpriteIssue = {

  /**
   * @description
   * Its color is see-through, and the game draws it solid all the same
   */
  SOLID: "sprite-solid",
} as const;

export type TSpriteIssue = (typeof ESpriteIssue)[keyof typeof ESpriteIssue];
