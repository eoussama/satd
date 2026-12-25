import type { TColor } from "@satd/model";



/**
 * @description
 * One line of a text, as the game breaks it off and hands it to be printed
 */
export interface ILine {

  /**
   * @description
   * The bytes the game writes for the line: its tokens are among them, and so is the space it wrapped at.
   * A token the game put back at the start of the line is there too.
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * Where the pen starts: the left end of the line, in pixels from the left of the screen
   */
  readonly x: number;

  /**
   * @description
   * The top of the line, in pixels from the top of the screen
   */
  readonly y: number;

  /**
   * @description
   * What the game measured for the line when it ended it, in pixels.
   * For text aligned to the left it is a place on the screen, since it starts from where the line does.
   * For centered text and text aligned to the right it is a width, with the space the line wrapped at for centered text.
   */
  readonly width: number;

  /**
   * @description
   * The color the line starts in: the color of the text for the first line,
   * and for each line after it the color the line before ended in
   */
  readonly color: TColor;
}
