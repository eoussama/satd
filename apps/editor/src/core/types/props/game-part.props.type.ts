import type { IGamePart } from "@satd/game";

import type { IGameReport } from "../game.type.ts";



/**
 * @description
 * Props of the GamePart component
 */
export interface IGamePartProps {

  /**
   * @description
   * What the folder has of the thing the row tells of
   */
  part: IGamePart;

  /**
   * @description
   * What is known of the game, which says whether what was found can be used
   */
  game: IGameReport;
}
