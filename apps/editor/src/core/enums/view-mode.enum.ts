/**
 * @description
 * The two ways the stage shows the TextDraws of the document
 */
export const EViewMode = {

  /**
   * @description
   * As the game draws them: its own fonts and textures, read from the user's game files, painted pixel for pixel
   */
  GAME: "game",

  /**
   * @description
   * As labeled wireframes, where the layout puts them, with no font and no texture of the game's
   */
  OUTLINE: "outline",
} as const;

export type TViewMode = (typeof EViewMode)[keyof typeof EViewMode];
