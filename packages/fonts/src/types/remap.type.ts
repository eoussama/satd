/**
 * @description
 * One entry of a remap: a run of glyph ids that a font draws from other slots than their own
 */
export interface IRemapRange {

  /**
   * @description
   * The first glyph id of the run
   */
  readonly first: number;

  /**
   * @description
   * The last glyph id of the run, which is the first again when the run is one id long
   */
  readonly last: number;

  /**
   * @description
   * The slot the first id is drawn from. Each id after it is drawn from the next slot.
   */
  readonly slot: number;
}
