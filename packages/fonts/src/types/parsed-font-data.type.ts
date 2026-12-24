import type { IFontDataProblem } from "./font-data-problem.type.ts";
import type { IFontData } from "./font-data.type.ts";



/**
 * @description
 * What reading a fonts.dat gives when the file can be used
 */
export interface IParsedFontData {

  /**
   * @description
   * The two tables of the file
   */
  readonly data: IFontData;

  /**
   * @description
   * What is odd about the file and does not keep the game from using it
   */
  readonly warnings: ReadonlyArray<IFontDataProblem>;
}
