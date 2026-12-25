import type { IFontData } from "@satd/fonts";



/**
 * @description
 * The state of what the editor knows of the user's game: what it read of the game's own files, in this browser.
 * The editor ships nothing of the game's, so until the user hands it their game folder it lays text out
 * with widths that stand in for the game's.
 */
export interface IGameState {

  /**
   * @description
   * The widths of the glyphs text is laid out with: those of the user's own data/fonts.dat once it was read,
   * and until then the ones that stand in for them, which give a text another width than the game does
   */
  data: IFontData;

  /**
   * @description
   * Take the widths of the glyphs text is laid out with from now on. The ones already in force tell no listener.
   *
   * @param data - The widths, as a fonts.dat gives them
   */
  setData: (data: IFontData) => void;
}
