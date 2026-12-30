/**
 * @description
 * What tells the four numbers of the frame around what is selected apart: where it starts and how large it is
 */
export type TFrameKey = "height" | "width" | "x" | "y";

/**
 * @description
 * One of those numbers, as the properties and the command menu have it
 */
export interface IFrameField {

  /**
   * @description
   * Which number it is
   */
  readonly key: TFrameKey;

  /**
   * @description
   * What stands before it in its field
   */
  readonly label: string;

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * What it is, in a sentence
   */
  readonly hint: string;

  /**
   * @description
   * What a change of it is called
   */
  readonly action: string;

  /**
   * @description
   * The smallest it can be, or nothing for a place, which can be anywhere
   */
  readonly min?: number;
}
