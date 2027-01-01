/**
 * @description
 * A line of a text that goes past an edge of the screen, of which the game leaves out every glyph and every button the pen comes to off the screen.
 * It tells what of the line is there, for whoever shows that in letters of another font.
 * See "Glyphs that start off the screen" in docs/rendering/text.md.
 */
export interface ICutLine {

  /**
   * @description
   * Where the pen is before each byte of the line and after the last one, in pixels from the left of the screen, whether anything is drawn there or not.
   * All of a token lies where the pen is as it comes to it.
   */
  readonly pens: ReadonlyArray<number>;

  /**
   * @description
   * Which byte of the line the first that is drawn is. It is the end of the line where nothing of it is drawn but the glyph the game finds behind a token that ends it.
   */
  readonly start: number;

  /**
   * @description
   * Which byte comes after the last that is drawn
   */
  readonly end: number;
}
