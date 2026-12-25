/**
 * @description
 * How a ruler is divided at a zoom
 */
export interface IRulerScale {

  /**
   * @description
   * How far apart the numbered ticks are, in canvas units: 1, 2 or 5 times a power of ten
   */
  readonly step: number;

  /**
   * @description
   * How many parts the ticks between two numbered ones divide their distance into
   */
  readonly divisions: number;

  /**
   * @description
   * How many decimals the numbers are written with, which is none unless the step is below 1
   */
  readonly decimals: number;
}
