import type { TNullable } from "@eoussama/core";

import type { ICopy } from "./copy.type.ts";
import type { IPiece } from "./piece.type.ts";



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

  /**
   * @description
   * Which prefab it is a copy of. It is left out for a group that follows none.
   */
  readonly copy?: ICopy;

  /**
   * @description
   * What it is of what comes ready-made, and how that is set. It is left out for any other group, and so for one that is a copy of a prefab.
   */
  readonly piece?: IPiece;

  /**
   * @description
   * Which part of the prefab it is, in the copy it stands in: the id of the group in the prefab. It is left out for one that is none.
   */
  readonly part?: string;
}
