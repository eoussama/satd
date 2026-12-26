import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A weapon in hand, as the HUD shows it
 */
export interface IHudWeapon {

  /**
   * @description
   * Its picture, as a sprite names it: a library, a colon and a texture. That of bare hands is hud:fist,
   * and that of a weapon lies in the dictionary of its model, as m4:m4icon does.
   */
  readonly icon: string;

  /**
   * @description
   * The shots that are left apart from those in the clip, and those in the clip, or null for what shows no ammunition, such as bare hands
   */
  readonly ammunition: TNullable<{ readonly spare: number; readonly clip: number }>;
}

/**
 * @description
 * What a player has, as the HUD tells of it
 */
export interface IHudPlayer {

  /**
   * @description
   * The health, of 100
   */
  readonly health: number;

  /**
   * @description
   * The armour, of 100
   */
  readonly armour: number;

  /**
   * @description
   * The money, which can be below zero
   */
  readonly money: number;

  /**
   * @description
   * The time of day
   */
  readonly clock: { readonly hours: number; readonly minutes: number };

  /**
   * @description
   * How many of the six stars are lit
   */
  readonly stars: number;

  /**
   * @description
   * The weapon in hand
   */
  readonly weapon: IHudWeapon;
}
