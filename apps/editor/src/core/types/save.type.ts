import type { TSaveTone } from "../enums/save-tone.enum.ts";



/**
 * @description
 * What the status bar says of the saving of the project
 */
export interface ISaveReport {

  /**
   * @description
   * How what is said is to be taken
   */
  readonly tone: TSaveTone;

  /**
   * @description
   * What is said, in a few words
   */
  readonly text: string;

  /**
   * @description
   * What it means for the work, in a sentence or two
   */
  readonly hint: string;

  /**
   * @description
   * Whether saving the project to a file is what there is to do about it
   */
  readonly actionable: boolean;
}
