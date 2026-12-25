import type { IPreviewCommand } from "@satd/layout";
import type { ITextDraw } from "@satd/model";

import { ECommandKind } from "@satd/layout";



/**
 * @description
 * Bring a number to what the client reads of it as a model number: 16 bits with a sign
 *
 * @param model - The number a script gives
 * @returns The number the client looks for a model under
 */
export function toModelNumber(model: number): number {
  return (model << 16) >> 16;
}

/**
 * @description
 * Make the command that paints the model preview of a TextDraw that is not on the screen: one that is hidden in the editor,
 * or that the game has no texture slot left for. It paints nothing by itself, and says what the picture is made of.
 *
 * @param textdraw - The TextDraw
 * @returns The command
 */
export function toPreviewCommand(textdraw: ITextDraw): IPreviewCommand {
  const { id, preview, backgroundColor, color } = textdraw;

  return {
    kind: ECommandKind.PREVIEW,
    textdrawId: id,
    rectangle: { left: 0, top: 0, right: 0, bottom: 0 },
    preview: { ...preview, model: toModelNumber(preview.model) },
    backgroundColor,
    color,
  };
}

/**
 * @description
 * Give what tells the picture of a model preview from any other: all it is made of. Two previews with one key
 * have the same picture, whatever TextDraw each is of. The color of the TextDraw is not in it: it tints the picture
 * as the picture is painted.
 *
 * @param command - The command that paints the preview
 * @returns The key
 */
export function toPreviewKey(command: IPreviewCommand): string {
  const { preview: { model, rotation, zoom, vehicleColors }, backgroundColor } = command;

  return [model, rotation.x, rotation.y, rotation.z, zoom, ...vehicleColors, backgroundColor].join(" ");
}
