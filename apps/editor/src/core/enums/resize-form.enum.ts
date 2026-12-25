/**
 * @description
 * What the rectangle of a TextDraw is made of, which decides what of it a handle changes.
 * A TextDraw has no width and no height of its own: the game works its rectangle out from what the TextDraw is.
 */
export const EResizeForm = {

  /**
   * @description
   * A sprite or a model preview: a place, and a text size that is a width and a height (docs/rendering/sprites.md)
   */
  PICTURE: "picture",

  /**
   * @description
   * A box with nothing in it to read, which is how a script draws a plain rectangle: the box is all there is to resize,
   * and it can be turned around, or thinner than the pixels the game adds around it (docs/rendering/box.md)
   */
  BLANK: "blank",

  /**
   * @description
   * A text in a room of its own: its lines wrap at a limit its text size sets, and its box, when it has one, ends there
   * (docs/rendering/layout.md, "The three meanings of the text size")
   */
  ROOM: "room",

  /**
   * @description
   * The box of a text aligned to the right, which always starts at the left of the screen and ends at the position
   * of the text (docs/rendering/layout.md, "Right aligned text")
   */
  REACH: "reach",

  /**
   * @description
   * A text with no box and no limit of its own: its letters are all there is of it
   */
  LETTERS: "letters",
} as const;

export type TResizeForm = (typeof EResizeForm)[keyof typeof EResizeForm];
