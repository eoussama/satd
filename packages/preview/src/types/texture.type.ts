import type { IImage } from "@satd/assets";



/**
 * @description
 * A texture of a model, decoded, with what its dictionary says of how it is read
 */
export interface IModelTexture {

  /**
   * @description
   * The name of the texture, by which the materials of a model ask for it
   */
  readonly name: string;

  /**
   * @description
   * How the dictionary says to sample it, as one of the filter modes of RenderWare.
   * It is the mode the file holds: the game changes two of the modes as it loads a dictionary, which is done on reading.
   */
  readonly filterMode: number;

  /**
   * @description
   * How it is read past its left and right edges, as one of the address modes of RenderWare
   */
  readonly addressU: number;

  /**
   * @description
   * How it is read past its top and bottom edges, as one of the address modes of RenderWare
   */
  readonly addressV: number;

  /**
   * @description
   * Whether the game takes the texture to have alpha, which makes it blend whatever is drawn with it.
   * It goes by the flag in the header of a compressed texture, and by the pixel format of any other.
   */
  readonly hasAlpha: boolean;

  /**
   * @description
   * Its levels, from full size down, each as red, green, blue and alpha.
   * A texture that is read without smaller copies needs the first alone.
   */
  readonly levels: ReadonlyArray<IImage>;
}
