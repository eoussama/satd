/**
 * @description
 * The colors a text can give a part of itself, each by the small letter of its token
 */
export const ETextColor = {
  /**
   * @description
   * ~r~
   */
  RED: "r",

  /**
   * @description
   * ~g~
   */
  GREEN: "g",

  /**
   * @description
   * ~b~
   */
  BLUE: "b",

  /**
   * @description
   * ~y~
   */
  YELLOW: "y",

  /**
   * @description
   * ~p~
   */
  PURPLE: "p",

  /**
   * @description
   * ~w~, which ~s~ gives as well
   */
  WHITE: "w",

  /**
   * @description
   * ~l~
   */
  BLACK: "l",
} as const;

export type TTextColor = (typeof ETextColor)[keyof typeof ETextColor];
