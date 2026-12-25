import type { IDisplayList, IDrawnTextDraw, IFlush, IGlyphCommand, IGlyphRun, TCommand, TRun } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { GLYPH_RUN } from "../consts/index.ts";
import { ECommandKind } from "../enums/index.ts";
import { readPlace } from "./place.helper.ts";



/**
 * @description
 * The runs each display list of this package was put together from, for as long as the list is kept
 */
const RUNS = new WeakMap<IDisplayList, ReadonlyArray<TRun>>();

/**
 * @description
 * List the commands a run stands for
 *
 * @param run - The run
 * @returns A command for each of its glyphs, in the order the game paints them
 */
function toGlyphCommands(run: IGlyphRun): Array<IGlyphCommand> {
  const { textdrawId, sheet, first, count, places, textures, colors } = run;
  const commands: Array<IGlyphCommand> = [];

  for (let glyph = first; glyph < first + count; glyph++) {
    const texture = textures[glyph];

    if (isDefined(texture)) {
      commands.push({ kind: ECommandKind.GLYPH, textdrawId, rectangle: readPlace(places, glyph), sheet, texture, color: colors[glyph] ?? 0 });
    }
  }

  return commands;
}

/**
 * @description
 * Put a display list together from runs. Its commands are made the first time somebody reads them, and kept from then on:
 * a screen has hundreds of thousands, and what paints the list run by run never reads one.
 *
 * @param runs - What the list paints, in the order it paints it
 * @param flushes - Each time the game empties its font buffer, with the commands it paints then
 * @param textdraws - The TextDraws of the screen, in the order the game draws them
 * @returns The display list
 */
export function createDisplayList(runs: ReadonlyArray<TRun>, flushes: ReadonlyArray<IFlush>, textdraws: ReadonlyArray<IDrawnTextDraw>): IDisplayList {
  let commands: ReadonlyArray<TCommand> | null = null;

  const list: IDisplayList = {
    get commands(): ReadonlyArray<TCommand> {
      commands ??= runs.flatMap((run): Array<TCommand> => run.kind === GLYPH_RUN ? toGlyphCommands(run) : [run]);

      return commands;
    },
    flushes,
    textdraws,
  };

  RUNS.set(list, runs);

  return list;
}

/**
 * @description
 * Tell what a display list paints in as few parts as it was put together from. One after the other they are the commands
 * of the list. The glyphs of a text come in runs, and a run or a command the last list had too is the same one here
 * for as long as nothing of it changed, which is what tells whoever paints one list after another what to paint anew.
 * A list this package did not put together is told command by command.
 *
 * @param list - The display list
 * @returns The runs and the commands, in the order they are painted
 */
export function getRuns(list: IDisplayList): ReadonlyArray<TRun> {
  return RUNS.get(list) ?? list.commands;
}

/**
 * @description
 * Tell how many commands of a display list a run stands for
 *
 * @param run - The run, or a command
 * @returns The number of glyphs of a run, or 1 for a command
 */
export function countCommands(run: TRun): number {
  return run.kind === GLYPH_RUN ? run.count : 1;
}
