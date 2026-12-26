/**
 * @description
 * The colors the user asks the editor to have
 */
export const ETheme = {

  /**
   * @description
   * The colors the system has, light or dark, which change as the system changes them
   */
  AUTO: "auto",

  /**
   * @description
   * Dark, whatever the system has
   */
  DARK: "dark",

  /**
   * @description
   * Light, whatever the system has
   */
  LIGHT: "light",
} as const;

export type TTheme = (typeof ETheme)[keyof typeof ETheme];
