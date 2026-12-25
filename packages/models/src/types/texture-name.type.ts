/**
 * @description
 * What a model file says of a texture: its name, and nothing of its pixels.
 * The game finds the texture by that name in the texture dictionary of the model.
 */
export interface ITextureName {

  /**
   * @description
   * The name of the texture, which the game compares without regard to the case of the letters a to z
   */
  readonly name: string;

  /**
   * @description
   * The name of the texture's mask, which is empty for most. The game does not use it.
   */
  readonly maskName: string;
}
