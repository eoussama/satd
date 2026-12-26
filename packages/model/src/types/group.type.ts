import type { TNullable } from "@eoussama/core";



/**
 * @description
 * A group: several TextDraws, and other groups, that are held together as one in the editor.
 * What is in it says so itself, with the id of the group. The game knows nothing of it.
 */
export interface IGroup {

  /**
   * @description
   * What tells it from every other group of the document. A TextDraw can have the same id.
   */
  readonly id: string;

  /**
   * @description
   * What the editor lists it under, which can be any text and is empty for a group nobody named
   */
  readonly name: string;

  /**
   * @description
   * The id of the group it is in, or null when it is in none
   */
  readonly group: TNullable<string>;
}
