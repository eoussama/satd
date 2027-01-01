import type { TSettingKind } from "@satd/model";

import { t } from "@satd/language";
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
    offer: t("settingWords.letEachCopyHaveItsOwnColor"),
    taken: t("settingWords.eachCopyCanHaveItsOwnColor"),
    letGo: name => t("settingWords.letGoOfNameAndKeepThe", { name }),
  },
  [EPieceValue.TEXT]: {
    offer: t("settingWords.letEachCopyHaveItsOwnText"),
    taken: t("settingWords.eachCopyCanHaveItsOwnText"),
    letGo: name => t("settingWords.letGoOfNameAndKeepThe2", { name }),
  },
  [EPieceValue.NUMBER]: {
    offer: t("settingWords.letEachCopyHaveItsOwnNumber"),
    taken: t("settingWords.eachCopyCanHaveItsOwnNumber"),
    letGo: name => t("settingWords.letGoOfNameAndKeepThe3", { name }),
  },
};
