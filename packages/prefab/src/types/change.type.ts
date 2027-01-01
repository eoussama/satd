import type { TOwnField } from "@satd/model";

import type { ECopyChange } from "../enums/index.ts";



/**
 * @description
 * A field of a TextDraw of a copy that is the copy's own
 */
export interface IFieldChange {

  /**
   * @description
   * What tells it from the other changes
   */
  readonly kind: typeof ECopyChange.FIELD;

  /**
   * @description
   * The part of the prefab the TextDraw is
   */
  readonly part: string;

  /**
   * @description
   * The field
   */
  readonly field: TOwnField;
}

/**
 * @description
 * A part of the prefab that was taken out of a copy
 */
export interface IWithoutChange {

  /**
   * @description
   * What tells it from the other changes
   */
  readonly kind: typeof ECopyChange.WITHOUT;

  /**
   * @description
   * The part
   */
  readonly part: string;
}

/**
 * @description
 * What was changed of a copy as a whole: the order and the groups of what is in it, or how large it is
 */
export interface IWholeChange {

  /**
   * @description
   * Which of the two it is
   */
  readonly kind: typeof ECopyChange.ORDER | typeof ECopyChange.SIZE;
}

/**
 * @description
 * What a copy was given for a setting of its prefab
 */
export interface ISettingChange {

  /**
   * @description
   * What tells it from the other changes
   */
  readonly kind: typeof ECopyChange.SETTING;

  /**
   * @description
   * The id of the setting
   */
  readonly setting: string;
}

/**
 * @description
 * Something that was changed by hand on a copy of a prefab, or on something ready-made
 */
export type THandChange = IFieldChange | IWholeChange | IWithoutChange;

/**
 * @description
 * Something that is a copy's own, and does not follow the prefab: what was changed on it by hand, and what it was given for the settings of the prefab
 */
export type TCopyChanged = ISettingChange | THandChange;
