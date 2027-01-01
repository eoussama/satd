/**
 * @description
 * A line of a text that goes past an edge of the screen, of which the game leaves out every glyph and every button the pen comes to off the screen.
 * It tells where the line is as if none were left out, for whoever shows it in letters of another font.
 * See "Glyphs that start off the screen" in docs/rendering/text.md.
 */
export interface ICutLine {

  /**
   * @description
   * The left edge of everything on the line, what is left out included, in pixels from the left of the screen
   */
  readonly left: number;

  /**
   * @description
   * The right edge of everything on the line, what is left out included
   */
  readonly right: number;

  /**
   * @description
   * Where the pen is before each byte of the line and after the last one, across. All of a token lies where the pen is as it comes to it.
   */
  readonly pens: ReadonlyArray<number>;

  /**
   * @description
   * Which byte of the line the first that is drawn is
   */
  readonly start: number;

  /**
   * @description
   * Which byte comes after the last that is drawn
   */
  readonly end: number;
}
