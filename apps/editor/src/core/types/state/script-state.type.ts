import type { TNullable } from "@eoussama/core";

import type { TReach } from "../../enums/reach.enum.ts";
import type { ILiveScript, IScriptNote } from "../script.type.ts";



/**
 * @description
 * The state of the Pawn code the project is exported as, wherever it shows: in the panel beside the canvas and in the dialog that exports it.
 * It is written in one place (core/export/live.helper.ts), and only while it shows somewhere.
 */
export interface IScriptState {

  /**
   * @description
   * What of the document is written
   */
  reach: TReach;

  /**
   * @description
   * The code as it was written last, or null while it shows nowhere
   */
  script: TNullable<ILiveScript>;

  /**
   * @description
   * What could not be written as the TextDraws have it. The list stays the very same one for as long as it says the same.
   */
  notes: ReadonlyArray<IScriptNote>;

  /**
   * @description
   * Whether the document has changed since in a way that takes too long to write at once, and is written once the change is over
   */
  isBehind: boolean;

  /**
   * @description
   * Take what of the document is to be written
   *
   * @param reach - Every TextDraw, or the selected ones
   */
  setReach: (reach: TReach) => void;

  /**
   * @description
   * Take the code of the document as it is now
   *
   * @param script - The code, with what it was written from
   * @param notes - What could not be written as the TextDraws have it
   */
  take: (script: ILiveScript, notes: ReadonlyArray<IScriptNote>) => void;

  /**
   * @description
   * Say whether the code is behind the document
   *
   * @param isBehind - Whether it is
   */
  wait: (isBehind: boolean) => void;

  /**
   * @description
   * Let go of the code, which shows nowhere anymore
   */
  drop: () => void;
}
