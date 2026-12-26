/**
 * @description
 * The two looks the editor has. Which of them it has now comes of the theme the user asks for and, where that is the system's, of the system.
 */
export const ELook = {

  /**
   * @description
   * Light words on dark surfaces
   */
  DARK: "dark",

  /**
   * @description
   * Dark words on light surfaces
   */
  LIGHT: "light",
} as const;

export type TLook = (typeof ELook)[keyof typeof ELook];
