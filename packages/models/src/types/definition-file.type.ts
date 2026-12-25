import type { ILineProblem } from "./line-problem.type.ts";
import type { TModelDefinition } from "./model-definition.type.ts";



/**
 * @description
 * A parent of a texture dictionary: where the game goes on looking for a texture the dictionary does not have
 */
export interface IDictionaryParent {

  /**
   * @description
   * The name of the dictionary
   */
  readonly name: string;

  /**
   * @description
   * The name of its parent
   */
  readonly parentName: string;
}

/**
 * @description
 * What a definition file holds for a preview: the models it declares and the parents it gives texture dictionaries
 */
export interface IDefinitionFile {

  /**
   * @description
   * The models the file declares, in the order of its lines
   */
  readonly models: ReadonlyArray<TModelDefinition>;

  /**
   * @description
   * The parents the file gives texture dictionaries, in the order of its lines
   */
  readonly parents: ReadonlyArray<IDictionaryParent>;

  /**
   * @description
   * What is wrong with lines of the file, each of which gave nothing or less than it should
   */
  readonly problems: ReadonlyArray<ILineProblem>;
}
