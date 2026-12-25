/**
 * @description
 * A stretch of the text of a sheet, counted in UTF-16 code units from 0
 */
export interface ISheetRange {

  /**
   * @description
   * Where the stretch starts
   */
  readonly start: number;

  /**
   * @description
   * Where the stretch ends, which is the place after its last character
   */
  readonly end: number;
}
