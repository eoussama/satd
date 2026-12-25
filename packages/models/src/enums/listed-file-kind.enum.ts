/**
 * @description
 * What the lines of the game's two lists of files can name, each by the word its line starts with.
 * The game reads data/default.dat first and data/gta.dat second, and does with each line what its first word says.
 */
export const EListedFileKind = {
  /**
   * @description
   * An archive, which the game registers
   */
  ARCHIVE: "IMG",

  /**
   * @description
   * A definition file, which says what each model number is
   */
  DEFINITIONS: "IDE",

  /**
   * @description
   * A texture dictionary, whose textures the game adds to a common one
   */
  DICTIONARY: "TEXDICTION",

  /**
   * @description
   * A collision file
   */
  COLLISION: "COLFILE",

  /**
   * @description
   * A loose model file, which the game reads as an object
   */
  MODEL: "MODELFILE",

  /**
   * @description
   * A loose model file, which the game reads as a clump
   */
  CLUMP: "HIERFILE",

  /**
   * @description
   * A file that places things on the map
   */
  PLACEMENT: "IPL",
} as const;

export type TListedFileKind = (typeof EListedFileKind)[keyof typeof EListedFileKind];
