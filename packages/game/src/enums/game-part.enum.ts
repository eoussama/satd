/**
 * @description
 * The things the editor reads from a game folder.
 * It can do without each of them, and draws less of a screen the way the game does.
 */
export const EGamePart = {
  /**
   * @description
   * The widths of the glyphs, which are in data/fonts.dat
   */
  FONT_DATA: "font-data",

  /**
   * @description
   * The two sheets the glyphs are cut from, which are in models/fonts.txd
   */
  FONT_SHEETS: "font-sheets",

  /**
   * @description
   * The sprite libraries that come with the game: models/hud.txd, models/particle.txd and the files of models/txd
   */
  SPRITES: "sprites",

  /**
   * @description
   * The pictures of the four buttons a token can draw, which are in models/pcbtns.txd
   */
  BUTTONS: "buttons",

  /**
   * @description
   * The sprite libraries SA-MP adds, in its own SAMP folder
   */
  SAMP_SPRITES: "samp-sprites",

  /**
   * @description
   * What a model preview is made from: the archives that hold the models, and the files that say what each model number is
   * and how a vehicle or a skin of it stands
   */
  MODELS: "models",
} as const;

export type TGamePart = (typeof EGamePart)[keyof typeof EGamePart];
