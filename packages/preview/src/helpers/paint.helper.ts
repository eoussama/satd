import type { TNullable } from "@eoussama/core";
import type { IColorChannels, IPreview } from "@satd/model";
import type { IMaterial } from "@satd/models";

import type { IModelTexture, IPreviewSource, ISceneMaterial } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { BYTES_PER_PIXEL, CHANNEL_MAX } from "@satd/raster";

import { DIRT_LEVELS, DIRT_TEXTURE, LAMP_MARKERS, LAMP_TEXTURE, PAINT_MARKERS } from "../consts/index.ts";
import { toNameKey } from "./table.helper.ts";
import { findModelTexture } from "./texture.helper.ts";



/**
 * @description
 * How many color numbers a vehicle has
 */
const COLOR_COUNT = 4;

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
 * Make the version of the dirt texture a vehicle of one dirt level is drawn with. Each color channel of a texel
 * is taken that many sixteenths of the way from white to what the texture holds, each part with its fraction dropped,
 * and its alpha is left as it was. Level 0 is white throughout.
 * See "Dirt" in docs/models.md.
 *
 * @param texture - The dirt texture, as its dictionary holds it
 * @param level - How dirty the vehicle is, from 0 to 15. Anything else is held to that.
 * @returns The texture a material that names the dirt texture is drawn with
 */
export function soilTexture(texture: IModelTexture, level: number): IModelTexture {
  const dirt = Math.min(Math.max(Math.trunc(level) || 0, 0), DIRT_LEVELS - 1);
  const levels = texture.levels.map((image) => {
    const pixels = image.pixels.map((channel, index) => {
      return index % BYTES_PER_PIXEL === BYTES_PER_PIXEL - 1
        ? channel
        : Math.trunc(channel * dirt / DIRT_LEVELS) + Math.trunc((DIRT_LEVELS - dirt) * CHANNEL_MAX / DIRT_LEVELS);
    });

    return { ...image, pixels };
  });

  return { ...texture, levels };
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
 * A material that uses the dirt texture gets the version of it for how dirty the vehicle is.
 * See "Colors", "Lights" and "Dirt" in docs/models.md.
 *
 * @param material - The material, as the model file holds it
 * @param dictionaries - The textures of the dictionary all vehicles share and of the vehicle's own, in that order
 * @param colors - The four colors of the vehicle, each null when the table of colors has no entry for its number
 * @param dirt - The version of the dirt texture for the vehicle, or null when its dictionaries do not have the texture
 * @returns The material as a mesh is drawn with it
 */
export function toVehicleMaterial(material: IMaterial, dictionaries: ReadonlyArray<ReadonlyArray<IModelTexture>>, colors: ReadonlyArray<TNullable<IColorChannels>>, dirt: TNullable<IModelTexture>): ISceneMaterial {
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
    texture: key === toNameKey(DIRT_TEXTURE) && isDefined(texture) ? dirt ?? texture : texture,
  };
}
