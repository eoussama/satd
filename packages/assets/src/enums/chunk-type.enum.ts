/**
 * @description
 * The chunks a texture dictionary is made of, numbered as RenderWare numbers them
 */
export const EChunkType = {
  /**
   * @description
   * The data of the chunk it is in
   */
  STRUCT: 0x01,

  /**
   * @description
   * Optional additions to the chunk it is in, empty in the game's own files
   */
  EXTENSION: 0x03,

  /**
   * @description
   * One texture, in the form a platform stores it in
   */
  TEXTURE_NATIVE: 0x15,

  /**
   * @description
   * A texture dictionary, which is the whole of a TXD file
   */
  TEXTURE_DICTIONARY: 0x16,
} as const;

export type TChunkType = (typeof EChunkType)[keyof typeof EChunkType];
