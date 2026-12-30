import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { IPicked, TPickedKind } from "../types/tool.type.ts";

import { splitSpriteText } from "@satd/model";
import { useCustomStore } from "../../state/custom.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { NO_VEHICLE_COLOR } from "../consts/vehicle.const.ts";
import { toCustomLibrary } from "../custom/entry.helper.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { isCustomNumber, isVehicleNumber } from "../model/number.helper.ts";



/**
 * @description
 * Check if what a tool draws or puts on the canvas is picked before that, beside the toolbox
 *
 * @param kind - What the tool draws or puts there
 * @returns True for a sprite, a model preview and a prefab, false for the others
 */
export function hasPicker(kind: TToolKind): kind is TPickedKind {
  return kind === EToolKind.SPRITE || kind === EToolKind.PREVIEW || kind === EToolKind.PREFAB;
}

/**
 * @description
 * Have a new sprite show a texture
 *
 * @param text - What a sprite names it with
 * @returns The change
 */
export function dressSprite(text: string): TTextDrawEdit {
  return textdraw => ({ ...textdraw, text });
}

/**
 * @description
 * Have a new model preview show a model. The colors it paints a vehicle with are left out for a model that is none.
 *
 * @param model - The number of the model
 * @returns The change
 */
export function dressPreview(model: number): TTextDrawEdit {
  return textdraw => ({
    ...textdraw,
    preview: { ...textdraw.preview, model, vehicleColors: isVehicleNumber(model) ? textdraw.preview.vehicleColors : [NO_VEHICLE_COLOR, NO_VEHICLE_COLOR] },
  });
}

/**
 * @description
 * Read what the tool of a kind draws that something is picked for: what was picked last, as far as the project that is on has it.
 * A custom model and its textures are of the project they are in, and another one has the number and the name for nothing.
 *
 * @returns What each shows, or null for what one of its kind starts with
 */
export function readPicked(): Pick<IPicked, "preview" | "sprite"> {
  const { preview, sprite } = useToolStore.getState().picked;
  const { customs } = useCustomStore.getState();
  const library = splitSpriteText(sprite ?? "")?.library.toLowerCase() ?? "";
  const isOfCustom = /^mdl-?\d+$/.test(library) && customs.every(custom => toCustomLibrary(custom.model).toLowerCase() !== library);

  return {
    sprite: isOfCustom ? null : sprite,
    preview: preview !== null && isCustomNumber(preview) && customs.every(custom => custom.model !== preview) ? null : preview,
  };
}

/**
 * @description
 * Have a new TextDraw of a kind show what was picked last for one, which only a sprite and a model preview have
 *
 * @param kind - The kind
 * @returns The change, which leaves a TextDraw of any other kind as it is, and one nothing was picked for yet
 */
export function dressPicked(kind: TTextDrawKind): TTextDrawEdit {
  const { preview, sprite } = readPicked();

  if (kind === ETextDrawKind.SPRITE && sprite !== null) {
    return dressSprite(sprite);
  }

  return kind === ETextDrawKind.PREVIEW && preview !== null ? dressPreview(preview) : textdraw => textdraw;
}
