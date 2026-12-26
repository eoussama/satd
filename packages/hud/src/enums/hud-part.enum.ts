/**
 * @description
 * The parts the game and SA-MP show over a screen, each of which can be shown without the others
 */
export const EHudPart = {

  /**
   * @description
   * The map at the lower left, with its ring, the letter for north and the arrow of the player
   */
  MAP: "map",

  /**
   * @description
   * The bar of the health, with the bar of the armour over it
   */
  HEALTH: "health",

  /**
   * @description
   * The money
   */
  MONEY: "money",

  /**
   * @description
   * The picture of the weapon in hand, with its ammunition
   */
  WEAPON: "weapon",

  /**
   * @description
   * The clock, which a script has to turn on
   */
  CLOCK: "clock",

  /**
   * @description
   * The six wanted stars, which show while the player is wanted
   */
  STARS: "stars",

  /**
   * @description
   * The chat of SA-MP at the upper left
   */
  CHAT: "chat",

  /**
   * @description
   * The list of kills of SA-MP, which shows once a script sends a kill
   */
  KILLS: "kills",
} as const;

export type THudPart = (typeof EHudPart)[keyof typeof EHudPart];
