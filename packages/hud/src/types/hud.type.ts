import type { IScreen } from "@satd/layout";

import type { THudClient } from "../enums/index.ts";
import type { IHudPlayer } from "./player.type.ts";



/**
 * @description
 * What the HUD of the game is worked out from
 */
export interface IHudInit {

  /**
   * @description
   * The screen it is shown on
   */
  readonly screen: IScreen;

  /**
   * @description
   * The client that shows it, which decides the shape of the map
   */
  readonly client: THudClient;

  /**
   * @description
   * What the player has
   */
  readonly player: IHudPlayer;
}
