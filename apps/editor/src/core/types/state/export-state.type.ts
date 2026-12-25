import type { TNullable } from "@eoussama/core";

import type { IExportSettings, IPawnSettings, IPictureSettings, IReadTextDraw } from "../export.type.ts";



/**
 * @description
 * The state of how the project being edited is exported. It is the project's, and is saved with it.
 */
export interface IExportState {

  /**
   * @description
   * How the project is exported: as Pawn code and as a picture, with what is remembered of code that was imported
   */
  settings: IExportSettings;

  /**
   * @description
   * Take how a project that was opened is exported, in place of how the one before it was
   *
   * @param settings - How the project is exported, or null for one that says nothing of it, which is exported as any new one is
   */
  open: (settings: TNullable<IExportSettings>) => void;

  /**
   * @description
   * Change options the project is written as Pawn code with. The ones that are not given stay as they are.
   *
   * @param change - The options to change
   */
  setPawn: (change: Partial<IPawnSettings>) => void;

  /**
   * @description
   * Change options the project is painted as a picture with. The ones that are not given stay as they are.
   *
   * @param change - The options to change
   */
  setPicture: (change: Partial<IPictureSettings>) => void;

  /**
   * @description
   * Remember what was read of the code some TextDraws were imported from, beside what is remembered already
   *
   * @param read - What was read, each under the id of its TextDraw
   */
  remember: (read: Readonly<Record<string, IReadTextDraw>>) => void;

  /**
   * @description
   * Let go of what was read of the code some TextDraws were imported from, as when new ones are to have their ids
   *
   * @param ids - The ids of the TextDraws. One nothing is remembered of changes nothing.
   */
  forget: (ids: ReadonlyArray<string>) => void;
}
