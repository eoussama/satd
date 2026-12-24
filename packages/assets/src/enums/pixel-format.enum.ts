/**
 * @description
 * The pixel formats a raster format can name, as the bits RenderWare gives them.
 * For a compressed texture it is the format its pixels would have uncompressed,
 * which tells DXT1 with one bit of alpha, 1555, from DXT1 without, 565.
 */
export const EPixelFormat = {
  RGBA_1555: 0x0100,
  RGB_565: 0x0200,
  RGBA_4444: 0x0300,
  LUMINANCE_8: 0x0400,
  RGBA_8888: 0x0500,
  RGB_888: 0x0600,
  RGB_555: 0x0A00,
} as const;

export type TPixelFormat = (typeof EPixelFormat)[keyof typeof EPixelFormat];
