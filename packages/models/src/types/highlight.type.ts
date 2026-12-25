/**
 * @description
 * The specular highlight of a material, which the game keeps in a chunk of its own
 */
export interface IHighlight {

  /**
   * @description
   * How strong the highlight is. The game gives a material no highlight when it is 0.
   */
  readonly strength: number;

  /**
   * @description
   * The name of the texture of the highlight, which the game looks for like any other texture of the model
   */
  readonly textureName: string;
}
