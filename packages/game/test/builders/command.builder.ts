import type { IDisplayList, IPreviewCommand, TCommand } from "@satd/layout";
import type { IPreview } from "@satd/model";

import { ECommandKind } from "@satd/layout";



/**
 * @description
 * Make the command of a model preview
 *
 * @param model - The model number
 * @param look - What differs from a preview that is not turned, at zoom 1 and with no colors set
 * @param textdrawId - The id of its TextDraw, which is the model number when left out
 * @param backgroundColor - Its background color
 * @returns The command
 */
export function buildPreview(model: number, look: Partial<IPreview> = {}, textdrawId: string = String(model), backgroundColor: number = 0x000000FF): IPreviewCommand {
  return {
    kind: ECommandKind.PREVIEW,
    textdrawId,
    rectangle: { left: 0, top: 0, right: 8, bottom: 8 },
    preview: { model, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1], ...look },
    backgroundColor,
    color: 0xFFFFFFFF,
  };
}

/**
 * @description
 * Make a display list of commands. What it tells besides them is not read here.
 *
 * @param commands - The commands, in the order they are painted
 * @returns The list
 */
export function buildList(...commands: ReadonlyArray<TCommand>): IDisplayList {
  return { commands, flushes: [], textdraws: [] };
}
