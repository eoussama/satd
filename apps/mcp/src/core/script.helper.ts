import type { IDocument, INamedColor, ITextDraw } from "@satd/model";
import type { IPawnExport, IPawnNamed, TPawnTarget } from "@satd/pawn";

import { exportPawn, INCLUDE_NAMES, toPawnNames } from "@satd/pawn";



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
 * Name a color of a palette so that it is told from all others
 *
 * @param palette - The id of the palette
 * @param color - The id of the color
 * @returns The key
 */
function toKey(palette: string, color: string): string {
  return JSON.stringify([palette, color]);
}

/**
 * @description
 * Tell the package which color of a palette something follows
 *
 * @param named - The color, or nothing where it follows none
 * @param argument - What of the TextDraw has it
 * @returns The argument with the color, or nothing
 */
function toNamed(named: INamedColor | undefined, argument: string): Record<string, IPawnNamed> {
  return named === undefined ? {} : { [argument]: { define: toKey(named.palette, named.color), ...named.alpha === undefined ? null : { alpha: named.alpha } } };
}

/**
 * @description
 * Make a TextDraw one the server takes as it is meant: a client shows no blank at the end of a text, and crashes at an empty one
 *
 * @param textdraw - The TextDraw
 * @param name - What it is called in the code
 * @returns The TextDraw
 */
function toSent(textdraw: ITextDraw, name: string): ITextDraw {
  return { ...textdraw, name, text: textdraw.text.replace(/ +$/, "") || "_" };
}

/**
 * @description
 * Write a screen as Pawn code. No name of it is one the includes of a script have.
 *
 * @param document - The screen
 * @param init - How it is written
 * @returns The code, with what there is to say of it
 */
export function writeScript(document: IDocument, init: IScriptInit): IPawnExport {
  const { groups, palettes, textdraws } = document;
  const { hasFunctions, hasNames, name, target } = init;
  const names = toPawnNames(textdraws.map(textdraw => textdraw.name), [...INCLUDE_NAMES]);

  return exportPawn(textdraws.map((textdraw, index) => toSent(textdraw, names[index] ?? textdraw.name)), {
    target,
    functions: true,
    gamemode: hasFunctions,
    functionName: name,
    groups,
    ...hasNames
      ? {
          taken: [...INCLUDE_NAMES],
          defines: palettes.flatMap(palette => palette.colors.map(color => ({ key: toKey(palette.id, color.id), name: color.name, value: color.color, heading: palette.name }))),
          named: Object.fromEntries(textdraws.map(({ id, named }) => [id, { ...toNamed(named?.color, "color"), ...toNamed(named?.boxColor, "boxColor"), ...toNamed(named?.backgroundColor, "backgroundColor") }])),
        }
      : null,
  });
}
