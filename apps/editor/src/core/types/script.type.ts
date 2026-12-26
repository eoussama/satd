import type { IPawnIssue } from "@satd/pawn";

import type { ILineRange } from "./code.type.ts";



/**
 * @description
 * TextDraws written as Pawn code, the way a project is exported
 */
export interface IScript {

  /**
   * @description
   * The code
   */
  readonly code: string;

  /**
   * @description
   * What could not be written as the TextDraws have it, in the words of the pawn package
   */
  readonly issues: ReadonlyArray<IPawnIssue>;

  /**
   * @description
   * The lines that create and set each TextDraw, by its id
   */
  readonly places: ReadonlyMap<string, ILineRange>;
}
