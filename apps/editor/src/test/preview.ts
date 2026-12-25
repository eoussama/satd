import type { IPreviewCommand } from "@satd/layout";
import type { IPreview } from "@satd/model";

import { ECommandKind } from "@satd/layout";



/**
 * @description
 * Make the command of a display list that paints a model preview, for a test
 *
 * @param model - The number of the model
 * @param look - What differs from a preview that is not turned, at a zoom of 1 and with no colors set
 * @param textdrawId - The id of its TextDraw
 * @param backgroundColor - Its background color, opaque black unless given
 * @returns The command
 */
export function createPreviewCommand(model: number, look: Partial<IPreview> = {}, textdrawId: string = "preview", backgroundColor: number = 0x000000FF): IPreviewCommand {
  return {
    kind: ECommandKind.PREVIEW,
    textdrawId,
    rectangle: { left: 0, top: 0, right: 64, bottom: 64 },
    preview: { model, rotation: { x: 0, y: 0, z: 0 }, zoom: 1, vehicleColors: [-1, -1], ...look },
    backgroundColor,
    color: 0xFFFFFFFF,
  };
}
