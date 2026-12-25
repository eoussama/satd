import type { IPawnIssue } from "@satd/pawn";

import type { ICode, ILineRange } from "./code.type.ts";



/**
 * @description
 * TextDraws written as Pawn code, as the export dialog shows them
 */
export interface IScript {

  /**
   * @description
   * The code
   */
  readonly code: ICode;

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
