/**
 * @description
 * The colors and the font the stage is drawn with. A canvas cannot name a design token,
 * so each is read once from the tokens of the interface, and nothing on the stage has a color of its own.
 */
export interface IStageTheme {

  /**
   * @description
   * The color of what surrounds the game's screen
   */
  readonly surround: string;

  /**
   * @description
   * The color of the game's screen before the game draws anything on it
   */
  readonly screen: string;

  /**
   * @description
   * The color of the lighter squares of the checkerboard the game's screen can show behind the TextDraws
   */
  readonly checkerLight: string;

  /**
   * @description
   * The color of the darker squares of the checkerboard
   */
  readonly checkerDark: string;

  /**
   * @description
   * The color of the frame around the game's screen
   */
  readonly frame: string;

  /**
   * @description
   * The color of what names something: the label of the game's screen, the names of the TextDraws, the numbers of the rulers
   */
  readonly label: string;

  /**
   * @description
   * The color of the lines the outline view draws a TextDraw with
   */
  readonly outline: string;

  /**
   * @description
   * The color of the text of a TextDraw in the outline view
   */
  readonly text: string;

  /**
   * @description
   * The color of the shade under the lines and around the letters of the outline view, where what lies behind them may be light
   */
  readonly shade: string;

  /**
   * @description
   * The color of the lines of the grid, which are drawn mostly transparent
   */
  readonly grid: string;

  /**
   * @description
   * The color of the rulers
   */
  readonly ruler: string;

  /**
   * @description
   * The color of the edge between the rulers and the canvas
   */
  readonly edge: string;

  /**
   * @description
   * The color of the marks that show where the pointer is
   */
  readonly mark: string;

  /**
   * @description
   * The color of the frame around a TextDraw that is selected or that the pointer is over
   */
  readonly select: string;

  /**
   * @description
   * The color of the dark line beside the frames, the handles and the guides, which has them seen over anything:
   * where their own color does not stand out from what is under them, this one does
   */
  readonly casing: string;

  /**
   * @description
   * The color of the label that tells the numbers of a drag
   */
  readonly readout: string;

  /**
   * @description
   * The color that lies on the two of them: the middle of a handle, and the words that tell the numbers of a drag
   */
  readonly onSelect: string;

  /**
   * @description
   * The color of the lines and the gaps that show what a drag caught on
   */
  readonly guide: string;

  /**
   * @description
   * The color of the words on the color of the guides
   */
  readonly onGuide: string;

  /**
   * @description
   * The font family of the interface, which is what every word on the stage is set in outside the game's own fonts
   */
  readonly font: string;
}
