/**
 * @description
 * A custom model of a server: the number it has there, and the model of the game it is made from.
 * The client takes everything but the textures and the shape from that model: the animations of a skin,
 * and the collision of an object whose own file brings none.
 * See "Custom models" in docs/models.md.
 */
export interface ICustomModel {

  /**
   * @description
   * The number the script gives the model: from 20001 to 30000 for a skin, and from -1000 down to -30000 for an object
   */
  readonly model: number;

  /**
   * @description
   * The number of the model it is based on: a skin for a skin, and an object of the map for an object
   */
  readonly base: number;
}

/**
 * @description
 * The two files of a custom model, which a script names and a client downloads
 */
export interface ICustomModelFiles {

  /**
   * @description
   * The bytes of the model file, which has the extension dff
   */
  readonly model: Uint8Array;

  /**
   * @description
   * The bytes of the texture dictionary, which has the extension txd
   */
  readonly dictionary: Uint8Array;
}
