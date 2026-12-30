import type { IDocument, IVector2 } from "@satd/model";



/**
 * @description
 * What is kept of a prefab beside what is in it, for its copies to follow it by
 */
export interface IPrefabMark {

  /**
   * @description
   * Which version it is, in milliseconds since the first of January 1970: when what a copy follows of it was last changed.
   * A later version has a larger one, wherever it was made.
   */
  readonly version: number;

  /**
   * @description
   * The version in which a place, a size or what they mean was last changed. A copy that is as recent as that need not be laid out again.
   */
  readonly shaped: number;

  /**
   * @description
   * Where its corner is on its own screen, in canvas units, which is what a copy is placed by. It goes along when all of the prefab is moved,
   * so that this moves none of the copies.
   */
  readonly origin: IVector2;
}

/**
 * @description
 * What a prefab is made with beside what is in it
 */
export interface IPrefabInit {

  /**
   * @description
   * What tells it from every other prefab
   */
  readonly id: string;

  /**
   * @description
   * What it is called
   */
  readonly name: string;

  /**
   * @description
   * The time, in milliseconds since the first of January 1970, which is its first version
   */
  readonly now: number;
}

/**
 * @description
 * A prefab: something that is saved under a name, to be put on a screen again and again. Copies of it follow it.
 */
export interface IPrefab extends IPrefabMark {

  /**
   * @description
   * What tells it from every other prefab, wherever it was made
   */
  readonly id: string;

  /**
   * @description
   * What is in it, and what it is called, which is the name of the document. A copy knows each TextDraw and each group of it by its id,
   * so these stay whatever the names become. It can hold copies of other prefabs, and none of itself.
   */
  readonly document: IDocument;
}
