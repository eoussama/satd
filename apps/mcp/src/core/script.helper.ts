import type { IDocument } from "@satd/model";
import type { IPawnExport, IPawnExportOptions, TPawnTarget } from "@satd/pawn";

import { toSentTextDraw } from "@satd/fonts";
import { DEFAULT_EXPORT_OPTIONS, exportPawn, INCLUDE_NAMES, toNamedColors, withOwnNames, withOwnOptions } from "@satd/pawn";



/**
 * @description
 * How a screen is written as Pawn code
 */
export interface IScriptInit {

  /**
   * @description
   * The server it is for
   */
  readonly target: TPawnTarget;

  /**
   * @description
   * What its functions are named after
   */
  readonly name: string;

  /**
   * @description
   * Whether the code has functions that show and hide the screen and say what a player clicked
   */
  readonly hasFunctions: boolean;

  /**
   * @description
   * Whether the colors of its palettes are written by their names
   */
  readonly hasNames: boolean;
}

/**
 * @description
 * Write a screen as Pawn code that compiles: no name of it is one the includes of a script have, and no text one the client crashes at
 *
 * @param document - The screen
 * @param init - How it is written
 * @returns The code, with what there is to say of it
 */
export function writeScript(document: IDocument, init: IScriptInit): IPawnExport {
  const { groups, palettes } = document;
  const { hasFunctions, hasNames, name, target } = init;
  const { issues: renamed, textdraws } = withOwnNames(document.textdraws.map(toSentTextDraw));
  const options: IPawnExportOptions = { ...DEFAULT_EXPORT_OPTIONS, target, functions: true, gamemode: hasFunctions, functionName: name, groups };
  const own = withOwnOptions(options, textdraws);
  const { issues, ...script } = exportPawn(textdraws, { ...options, ...own.names, ...hasNames ? { ...toNamedColors(textdraws, groups, palettes), taken: [...INCLUDE_NAMES] } : null });

  return { ...script, issues: [...own.issues, ...renamed, ...issues] };
}
