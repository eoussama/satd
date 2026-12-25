import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IPreview } from "@satd/model";
import type { IMaterial } from "@satd/models";

import type { IModelTexture, IPreviewSource, ISceneHighlight, ISceneMaterial } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { EAddressMode, EFilterMode } from "@satd/assets";
import { CHANNEL_MAX } from "@satd/raster";

import { DIRT_TEXTURE, GLOSS_SCALE, HIGHLIGHT_POWER, HIGHLIGHT_SCALE, LAMP_MARKERS, LAMP_TEXTURE, PAINT_MARKERS, PLATE_BACK_DESIGN, PLATE_BACK_TEXTURE, PLATE_COLOR, PLATE_TEXTURE } from "../consts/index.ts";
import { toNameKey } from "./table.helper.ts";
import { findModelTexture } from "./texture.helper.ts";



/**
 * @description
 * How many color numbers a vehicle has
 */
const COLOR_COUNT = 4;

/**
 * @description
 * Make a texture of one color, which stands for one the client draws in that color from edge to edge
 *
 * @param name - The name of the texture it stands for
 * @param color - The color
 * @returns The texture, of one texel
 */
function toPlainTexture(name: string, color: IColorChannels): IModelTexture {
  return {
    name,
    filterMode: EFilterMode.LINEAR,
    addressU: EAddressMode.WRAP,
    addressV: EAddressMode.WRAP,
    hasAlpha: false,
    levels: [{ width: 1, height: 1, pixels: new Uint8Array([color.red, color.green, color.blue, color.alpha]) }],
  };
}

/**
 * @description
 * What the client has in the place of two textures of the dictionary all vehicles share, each under the key of its name:
 * a clean one for the dirt, and for a number plate the color the client clears its texture to, without the text it writes
 * on it. The text is in the font the player has set for the chat, which is not to be had here, and at the size
 * of a preview it is a smudge.
 */
const CLIENT_TEXTURES: ReadonlyMap<string, IModelTexture> = new Map([
  [toNameKey(DIRT_TEXTURE), toPlainTexture(DIRT_TEXTURE, { red: CHANNEL_MAX, green: CHANNEL_MAX, blue: CHANNEL_MAX, alpha: CHANNEL_MAX })],
  [toNameKey(PLATE_TEXTURE), toPlainTexture(PLATE_TEXTURE, PLATE_COLOR)],
]);

/**
 * @description
 * Tell whether the red, the green and the blue of a color are those of one of a list of markers
 *
 * @param color - The color of a material
 * @param markers - The markers, each as red, green and blue
 * @returns The place of the marker the color has, or -1 when it has none of them
 */
function findMarker(color: IColorChannels, markers: ReadonlyArray<readonly [number, number, number]>): number {
  return markers.findIndex(([red, green, blue]) => color.red === red && color.green === green && color.blue === blue);
}

/**
 * @description
 * List the four color numbers of a vehicle as the client leaves them: the four the game gave it when it made it,
 * which are four zeros for a model with no list of colors, with the first two replaced by the two colors
 * of the preview when neither of them is -1. The client takes a color number as one byte.
 * See "Colors" under "A vehicle" in docs/models.md.
 *
 * @param preview - What the preview shows
 * @param source - What was read for the vehicle
 * @returns The four color numbers, each from 0 to 255
 */
export function listVehicleColors(preview: IPreview, source: IPreviewSource): ReadonlyArray<number> {
  const [first, second] = preview.vehicleColors;
  const given = Array.from({ length: COLOR_COUNT }, (_, index) => (source.paint?.[index] ?? 0) & CHANNEL_MAX);

  return first === -1 || second === -1 ? given : [first & CHANNEL_MAX, second & CHANNEL_MAX, ...given.slice(2)];
}

/**
 * @description
 * Tell which of the four colors of a vehicle a material takes, by the color that marks it in the model file
 *
 * @param material - The material, as the model file holds it
 * @returns The place of the color among the four, or -1 for a material that is no paint
 */
export function findPaint(material: IMaterial): number {
  return findMarker(material.color, PAINT_MARKERS);
}

/**
 * @description
 * Give what the client and the game draw in the place of a texture of a vehicle: the client a white one for the dirt
 * and its own for a number plate, and the game one of its designs for what is around the plate, held to its edges.
 *
 * @param texture - The texture a material names
 * @param dictionaries - The textures of the dictionaries of the vehicle, which hold the designs
 * @returns The texture that is drawn. Any texture but those three is drawn as it is.
 */
function toDrawnTexture(texture: IModelTexture, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>): IModelTexture {
  const key = toNameKey(texture.name);
  const design = key === toNameKey(PLATE_BACK_TEXTURE) ? findModelTexture(dictionaries, PLATE_BACK_DESIGN) : null;

  return isDefined(design)
    ? { ...design, addressU: EAddressMode.CLAMP, addressV: EAddressMode.CLAMP }
    : CLIENT_TEXTURES.get(key) ?? texture;
}

/**
 * @description
 * Give the highlight of a material of a vehicle as the game draws it: as strong as its file says it is, scaled by how lit
 * the place of the vehicle is and held to all the light gives. Its strength in the file also says how sharp it is.
 * The material names a texture for its highlight, which the game never draws. It only has to be there.
 * See "Highlights" in docs/models.md.
 *
 * @param material - The material, as the model file holds it
 * @param dictionaries - The textures of the dictionaries of the vehicle, in the order the game looks in them
 * @param measure - How lit the place of the vehicle is
 * @returns The highlight, or null for a material that has none, or whose texture for it is in none of the dictionaries
 */
function toHighlight(material: IMaterial, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, measure: number): TNullable<ISceneHighlight> {
  const { highlight } = material;

  return isDefined(highlight) && highlight.strength !== 0 && isDefined(findModelTexture(dictionaries, highlight.textureName))
    ? { strength: Math.min(measure * GLOSS_SCALE * highlight.strength * HIGHLIGHT_SCALE, 1), power: highlight.strength * HIGHLIGHT_POWER }
    : null;
}

/**
 * @description
 * Give what a mesh of a vehicle is drawn with for a material of its model file, once the game has painted the vehicle.
 * A material that is drawn with the texture of the lamps is made white, whatever its color, and takes no paint:
 * the color of such a material says which lamp it is, and the lamps of a vehicle that was just made are off.
 * Any other material with one of the four colors that mark paint takes the red, the green and the blue of that color
 * of the vehicle and keeps its alpha. A marking color the game has not replaced counts as black when it draws
 * a vehicle: that is what paint whose color the table does not have comes out as, and a material with the color
 * of a lamp that is drawn with another texture or with none.
 * The dirt is drawn white, as the client has it. The two textures of a number plate are placeholders,
 * and what stands for them is drawn.
 * See "Colors", "Lights", "Dirt" and "Number plates" in docs/models.md.
 *
 * @param material - The material, as the model file holds it
 * @param dictionaries - The textures of the dictionary all vehicles share and of the vehicle's own, in that order
 * @param colors - The four colors of the vehicle, each null when the table of colors has no entry for its number
 * @param measure - How lit the place of the vehicle is, which its highlights go by
 * @returns The material as a mesh is drawn with it
 */
export function toVehicleMaterial(material: IMaterial, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, colors: ReadonlyArray<TNullable<IColorChannels>>, measure: number): ISceneMaterial {
  const { alpha } = material.color;
  const name = material.texture?.name;
  const key = isDefined(name) ? toNameKey(name) : null;
  const texture = isDefined(name) ? findModelTexture(dictionaries, name) : null;
  const isLamp = isDefined(texture) && key === toNameKey(LAMP_TEXTURE);
  const paint = isLamp ? null : colors[findPaint(material)];
  const isMarked = findPaint(material) >= 0 || findMarker(material.color, LAMP_MARKERS) >= 0;
  const shade = isLamp ? CHANNEL_MAX : 0;

  return {
    color: isDefined(paint) ? { red: paint.red, green: paint.green, blue: paint.blue, alpha } : isLamp || isMarked ? { red: shade, green: shade, blue: shade, alpha } : material.color,
    ambient: material.ambient,
    diffuse: material.diffuse,
    texture: isNil(texture) ? null : toDrawnTexture(texture, dictionaries),
    highlight: toHighlight(material, dictionaries, measure),
    reflection: null,
  };
}
