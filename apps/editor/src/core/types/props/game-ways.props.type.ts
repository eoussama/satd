import type { TGameReading } from "../../enums/game-reading.enum.ts";



/**
 * @description
 * Props of the GameWays component
 */
export interface IGameWaysProps {

  /**
   * @description
   * What the folder the user hands over is read for: in place of what is kept, or over it
   */
  reading: TGameReading;

  /**
   * @description
   * Whether the ways are off, as they are while a folder is being read
   */
  disabled: boolean;
}
