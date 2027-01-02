import type { TNullable } from "@eoussama/core";
import type { IReadPicture } from "@satd/picture";



/**
 * @description
 * What a tool answers an AI
 */
export interface IAnswer {

  /**
   * @description
   * What it says
   */
  readonly text: string;

  /**
   * @description
   * What it shows, or null where there is nothing to see
   */
  readonly picture: TNullable<IReadPicture>;
}
