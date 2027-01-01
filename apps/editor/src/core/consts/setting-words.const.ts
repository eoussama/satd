import type { TSettingKind } from "@satd/model";

import { EPieceValue } from "@satd/model";



/**
 * @description
 * What is said of a setting of a prefab, by what it is: each a whole sentence, with the name of the setting where it has one in it
 */
export interface ISettingWords {

  /**
   * @description
   * What is offered where something takes no setting
   */
  readonly offer: string;

  /**
   * @description
   * What is so where something takes one
   */
  readonly taken: string;

  /**
   * @description
   * What letting go of one does, by its name
   */
  readonly letGo: (name: string) => string;
}

/**
 * @description
 * What is said of the settings of each kind
 */
export const SETTING_WORDS: Readonly<Record<TSettingKind, ISettingWords>> = {
  [EPieceValue.COLOR]: {
    offer: "Let each copy have its own color",
    taken: "Each copy can have its own color",
    letGo: name => `Let go of ${name}, and keep the color`,
  },
  [EPieceValue.TEXT]: {
    offer: "Let each copy have its own text",
    taken: "Each copy can have its own text",
    letGo: name => `Let go of ${name}, and keep the text`,
  },
  [EPieceValue.NUMBER]: {
    offer: "Let each copy have its own number",
    taken: "Each copy can have its own number",
    letGo: name => `Let go of ${name}, and keep the number`,
  },
};
