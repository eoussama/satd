import type { ISurface } from "@satd/raster";

import type { IFrame } from "../../src/types/frame.type.ts";
import type { ITexture } from "../../src/types/texture.type.ts";

import { invariant, isDefined } from "@eoussama/core";
import { addressTexel, blendChannel, BYTES_PER_PIXEL, CHANNEL_MAX, ETextureAddress, filterTexels, roundChannel, tintChannel } from "@satd/raster";

import { ACROSS_OFFSET, BATCH_FIELDS, DOWN_OFFSET, MODE_OFFSET, QUAD_BYTES, SLANT_OFFSET, SPAN_OFFSET, TEXTURE_UNITS, TINT_OFFSET } from "../../src/consts/index.ts";
import { ESampling, ESource } from "../../src/enums/index.ts";



/**
 * @description
 * How many bytes a number of a quad takes
 */
const FLOAT_BYTES = 4;

/**
 * @description
 * The texels of a texture the graphics card would hold, for a paint that stands in for it
 */
export interface ITexels {

  /**
   * @description
   * The texels row by row from the top left
   */
  readonly data: Uint8Array;

  /**
   * @description
   * How many bytes a texel takes: 1 for an alpha map, 4 for a picture
   */
  readonly channels: number;
}

/**
 * @description
 * Read four numbers of a quad
 *
 * @param view - The quads
 * @param offset - Where the first of the four starts, in bytes
 * @returns The four numbers
 */
function readFloats(view: DataView, offset: number): readonly [number, number, number, number] {
  return [view.getFloat32(offset, true), view.getFloat32(offset + FLOAT_BYTES, true), view.getFloat32(offset + FLOAT_BYTES * 2, true), view.getFloat32(offset + FLOAT_BYTES * 3, true)];
}

/**
 * @description
 * Find the texel a pixel reads along one axis and how far it lies toward the next, the way the shader does:
 * from the place of the first pixel in two parts, the step in two parts, and how many pixels further the pixel lies
 *
 * @param axis - The four numbers of the axis
 * @param count - How many pixels the pixel lies from the first one of the quad
 * @param lean - How many texels further the pixel reads because the part of the texture slants
 * @param nearest - Whether the texture is read from the nearest texel alone
 * @returns The texel, which may lie past either edge of the texture, and the weight of the one after it
 */
function locate(axis: readonly [number, number, number, number], count: number, lean: number, nearest: boolean): readonly [number, number] {
  const [whole, rest, coarse, fine] = axis;
  const turns = coarse * count;
  const left = (turns - Math.floor(turns)) + rest + fine * count + lean;

  return [whole + Math.floor(turns) + Math.floor(left), nearest ? 0 : left - Math.floor(left)];
}

/**
 * @description
 * Paint the quads of a frame on a surface by the arithmetic the shader of the renderer is written to do,
 * so that what is written into the buffers can be held to the software paint without a graphics card.
 * It reads the buffers the way the graphics card does, byte by byte, and weighs, tints and blends
 * with the same helpers as the software paint.
 *
 * @param frame - The buffers of the frame
 * @param batches - How many draw calls they hold
 * @param surface - The surface to paint on, which is left as it was
 * @param sources - The texels of each texture the quads read
 * @returns The painted surface
 */
export function paintFrame(frame: IFrame, batches: number, surface: ISurface, sources: ReadonlyMap<ITexture, ITexels>): ISurface {
  const pixels = new Uint8Array(surface.pixels);
  const target = new DataView(pixels.buffer);
  const view = new DataView(frame.data);
  const calls = new DataView(frame.batches.buffer);

  for (let batch = 0; batch < batches; batch++) {
    const first = calls.getInt32(batch * BATCH_FIELDS * 4, true);
    const count = calls.getInt32((batch * BATCH_FIELDS + 1) * 4, true);

    for (let quad = first; quad < first + count; quad++) {
      const offset = quad * QUAD_BYTES;
      const [left, top, right, bottom] = readFloats(view, offset + SPAN_OFFSET * FLOAT_BYTES);
      const across = readFloats(view, offset + ACROSS_OFFSET * FLOAT_BYTES);
      const down = readFloats(view, offset + DOWN_OFFSET * FLOAT_BYTES);
      const slant = readFloats(view, offset + SLANT_OFFSET * FLOAT_BYTES);
      const tint = [0, 1, 2, 3].map(channel => view.getUint8(offset + TINT_OFFSET + channel));
      const unit = view.getUint8(offset + MODE_OFFSET);
      const source = view.getUint8(offset + MODE_OFFSET + 1);
      const sampling = view.getUint8(offset + MODE_OFFSET + 2);
      const isSolid = view.getUint8(offset + MODE_OFFSET + 3) !== 0;
      const texture = frame.textures[batch * TEXTURE_UNITS + unit];
      const texels = isDefined(texture) ? sources.get(texture) : undefined;
      const address = (sampling & ESampling.WRAP) !== 0 ? ETextureAddress.WRAP : ETextureAddress.CLAMP;
      const isNearest = (sampling & ESampling.NEAREST) !== 0;

      for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
          let texel = [CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX];

          if (source !== ESource.FLAT) {
            invariant(isDefined(texture) && isDefined(texels), "a quad that reads a texture has one at its unit");

            const lean = slant[3] * Math.min(slant[0] + slant[1] * (x - left) - slant[2] * (y - top), 0);
            const [column, weightAcross] = locate(across, x - left, 0, isNearest);
            const [row, weightDown] = locate(down, y - top, lean, isNearest);
            const read = new DataView(texels.data.buffer, texels.data.byteOffset, texels.data.byteLength);
            const at = (i: number, j: number, channel: number): number => read.getUint8((addressTexel(j, texture.height, address) * texture.width + addressTexel(i, texture.width, address)) * texels.channels + channel);
            const filtered = Array.from({ length: texels.channels }, (_, channel) => filterTexels(at(column, row, channel), at(column + 1, row, channel), at(column, row + 1, channel), at(column + 1, row + 1, channel), weightAcross, weightDown));

            texel = source === ESource.ALPHA_MAP ? [CHANNEL_MAX, CHANNEL_MAX, CHANNEL_MAX, filtered[0] ?? 0] : filtered;
          }

          const [red = 0, green = 0, blue = 0, alpha = 0] = texel.map((channel, index) => tintChannel(channel, tint[index] ?? 0));
          const pixel = (y * surface.width + x) * BYTES_PER_PIXEL;

          if (isSolid) {
            [red, green, blue].forEach((channel, index) => target.setUint8(pixel + index, roundChannel(channel)));
            target.setUint8(pixel + 3, CHANNEL_MAX);
          }
          else {
            [red, green, blue, CHANNEL_MAX].forEach((channel, index) => target.setUint8(pixel + index, blendChannel(channel, target.getUint8(pixel + index), alpha)));
          }
        }
      }
    }
  }

  return { width: surface.width, height: surface.height, pixels };
}
