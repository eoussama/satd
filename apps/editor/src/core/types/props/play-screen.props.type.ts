import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";



/**
 * @description
 * Props of the PlayScreen component: what the preview is run in, as the hook that runs it gives it
 */
export interface IPlayScreenProps {

  /**
   * @description
   * For the element whose size is the room there is for the game's screen
   */
  readonly roomRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * For the element in it that is as large as the screen shows, and holds a button for each thing that can be selected
   */
  readonly boardRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * For the element in that one which the screen is painted in
   */
  readonly hostRef: RefObject<TNullable<HTMLDivElement>>;
}
