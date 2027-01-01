/**
 * @description
 * The kinds of what can be changed on a copy of a prefab, each of which can be put back by itself
 */
export const ECopyChange = {

  /**
   * @description
   * A field of one of its TextDraws
   */
  FIELD: "field",

  /**
   * @description
   * A part of the prefab that was taken out
   */
  WITHOUT: "without",

  /**
   * @description
   * The order or the groups of what is in it
   */
  ORDER: "order",

  /**
   * @description
   * How large it is as a whole
   */
  SIZE: "size",

  /**
   * @description
   * What it was given for a setting of the prefab. It is none that was made by hand, and is put back all the same.
   */
  SETTING: "setting",
} as const;

export type TCopyChange = (typeof ECopyChange)[keyof typeof ECopyChange];
