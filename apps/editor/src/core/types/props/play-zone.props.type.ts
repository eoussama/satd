import type { ISize } from "@satd/viewport";

import type { IPlayZone } from "../play.type.ts";



/**
 * @description
 * Props of the PlayZone component
 */
export interface IPlayZoneProps {

  /**
   * @description
   * What a player can select
   */
  zone: IPlayZone;

  /**
   * @description
   * The size of the game's screen, in pixels, which the place of the zone is told in
   */
  screen: ISize;

  /**
   * @description
   * Whether the player selects, and the keyboard goes to it
   */
  isLive: boolean;

  /**
   * @description
   * Whether its rectangle shows
   */
  isShown: boolean;
}
