/**
 * @description
 * The Direct3D formats the header of a texture can name, numbered as Direct3D numbers them.
 * The compressed ones are four characters stored in order, so DXT1 is 0x31545844.
 */
export const ED3dFormat = {
  A8R8G8B8: 21,
  X8R8G8B8: 22,
  R5G6B5: 23,
  X1R5G5B5: 24,
  A1R5G5B5: 25,
  A4R4G4B4: 26,
  P8: 41,
  L8: 50,
  DXT1: 0x31545844,
  DXT2: 0x32545844,
  DXT3: 0x33545844,
  DXT4: 0x34545844,
  DXT5: 0x35545844,
} as const;

export type TD3dFormat = (typeof ED3dFormat)[keyof typeof ED3dFormat];
