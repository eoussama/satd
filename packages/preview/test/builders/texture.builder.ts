import type { IImage, ITexture } from "@satd/assets";

import type { IModelTexture } from "../../src/types/texture.type.ts";

import { EAddressMode, ED3dFormat, EFilterMode, EPixelFormat, ETextureFormat } from "@satd/assets";



/**
 * @description
 * A color as its four channels: red, green, blue and alpha
 */
export type TRgba = readonly [number, number, number, number];

/**
 * @description
 * Build a level of a texture from its texels, row by row from the top left
 *
 * @param width - How many texels wide it is
 * @param texels - Its texels, each as red, green, blue and alpha
 * @returns The level
 */
export function buildImage(width: number, texels: ReadonlyArray<TRgba>): IImage {
  return { width, height: texels.length / width, pixels: new Uint8Array(texels.flat()) };
}

/**
 * @description
 * Build a level of one color throughout
 *
 * @param size - How many texels wide and tall it is
 * @param color - The color of every texel
 * @returns The level
 */
export function buildFlatImage(size: number, color: TRgba): IImage {
  return buildImage(size, Array.from<TRgba>({ length: size * size }).fill(color));
}

/**
 * @description
 * Build a texture as a model is drawn with it. It is read between its texels and wraps around, unless told otherwise.
 *
 * @param levels - Its levels, from full size down
 * @param values - What differs from that
 * @returns The texture
 */
export function buildTexture(levels: ReadonlyArray<IImage>, values: Partial<Omit<IModelTexture, "levels">> = {}): IModelTexture {
  return { name: "paint", filterMode: EFilterMode.LINEAR, addressU: EAddressMode.WRAP, addressV: EAddressMode.WRAP, hasAlpha: false, levels, ...values };
}

/**
 * @description
 * Build a texture of a dictionary that is stored uncompressed, 4 bytes a pixel, with one level
 *
 * @param width - How many pixels wide it is
 * @param texels - Its pixels, each as red, green, blue and alpha
 * @param values - What differs from a texture that is stored with alpha
 * @returns The texture, as a dictionary holds it
 */
export function buildStoredTexture(width: number, texels: ReadonlyArray<TRgba>, values: Partial<ITexture> = {}): ITexture {
  const height = texels.length / width;

  return {
    name: "stored",
    maskName: "",
    filterMode: EFilterMode.NEAREST,
    addressU: EAddressMode.WRAP,
    addressV: EAddressMode.CLAMP,
    rasterFormat: EPixelFormat.RGBA_8888,
    d3dFormat: ED3dFormat.A8R8G8B8,
    width,
    height,
    depth: 32,
    hasAlpha: true,
    isCompressed: false,
    format: ETextureFormat.RGBA_8888,
    palette: null,
    levels: [{ width, height, data: new Uint8Array(texels.flatMap(([red, green, blue, alpha]) => [blue, green, red, alpha])) }],
    ...values,
  };
}
