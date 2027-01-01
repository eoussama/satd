/**
 * @description
 * The colors and the font the stage is drawn with. A canvas cannot name a design token,
 * so each is read from the tokens of the interface, and again when the look of the editor changes: nothing on the stage has a color of its own.
 *
 * What the game's screen shows is the game's, and is as dark whatever the look of the editor is. So what is drawn over the screen goes by the screen,
 * with colors that are the same in both looks: the wireframes and the words of the outline view, the shade under them and the grid.
 * What lies around the screen is the editor's, and goes by its look: the surround, the rulers, the label of the screen,
 * and what the outline view draws of a TextDraw beyond the edge of the screen.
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
   * The color of what names something around the game's screen: the label of the screen and the numbers of the rulers
   */
  readonly label: string;

  /**
   * @description
   * The color of the lines the outline view draws a TextDraw with, over the game's screen
   */
  readonly outline: string;

  /**
   * @description
   * The color of the name of a TextDraw in the outline view, and of what a picture is of, over the game's screen
   */
  readonly name: string;

  /**
   * @description
   * The color of the text of a TextDraw in the outline view, over the game's screen
   */
  readonly text: string;

  /**
   * @description
   * The color of the lines, of the name and of what a picture is of, as far as a TextDraw lies beyond the edge of the game's screen
   */
  readonly outerOutline: string;

  /**
   * @description
   * The color of the text of a TextDraw, as far as it lies beyond the edge of the game's screen
   */
  readonly outerText: string;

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
   * The color that lies on the two of them: the middle of a handle, and the words that tell the numbers of a drag. It lies on the one below as well.
   */
  readonly onSelect: string;

  /**
   * @description
   * The color of what the game has nothing for in a text that is typed, such as a tilde alone, and of what such a one is written out on
   */
  readonly wrong: string;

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
   * The color of the guides that were dragged out of the rulers, which lie over anything there is and have no dark line beside them:
   * it stands out from black and from white, and from the two colors above by its hue
   */
  readonly guideline: string;

  /**
   * @description
   * The font family of the interface, which is what every word on the stage is set in outside the game's own fonts
   */
  readonly font: string;
}
