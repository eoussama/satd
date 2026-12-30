/**
 * @description
 * A picture of San Andreas that comes with the editor
 */
export interface IScene {

  /**
   * @description
   * What a project keeps of it, and what its files are named after
   */
  readonly name: string;

  /**
   * @description
   * What it is called
   */
  readonly title: string;

  /**
   * @description
   * What else people look for it by, for the command menu
   */
  readonly words: string;
}
