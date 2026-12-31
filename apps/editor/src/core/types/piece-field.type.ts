import type { TPieceSettingInfo } from "@satd/model";



/**
 * @description
 * A setting of something ready-made as the properties and the command menu have it
 */
export interface IPieceField<T extends TPieceSettingInfo = TPieceSettingInfo> {

  /**
   * @description
   * The setting: what it takes, and what it starts as
   */
  readonly setting: T;

  /**
   * @description
   * What it is called, for the kind it is of: what a button calls its text is the title of a window
   */
  readonly title: string;

  /**
   * @description
   * What a change of it is called, for undo to say: "Change corner"
   */
  readonly action: string;

  /**
   * @description
   * What the field is called beside a number, in a letter: "R"
   */
  readonly label: string;

  /**
   * @description
   * What it is, in a sentence, for one whose name does not say it all, or an empty text
   */
  readonly hint: string;

  /**
   * @description
   * What else people call it, for the command menu
   */
  readonly words: string;
}
