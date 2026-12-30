import type { IKnownPrefab } from "../prefab.type.ts";



/**
 * @description
 * The prefabs of this browser, which are the same for every project of it. Each is kept beside the projects, as a project of its own (core/prefab/library.helper.ts).
 */
export interface IPrefabState {

  /**
   * @description
   * The prefabs, by their names. A list is never changed in place.
   */
  readonly prefabs: ReadonlyArray<IKnownPrefab>;

  /**
   * @description
   * What the browser keeps as a prefab and nobody can read, such as one of a newer version of the editor: the ids
   */
  readonly unread: ReadonlySet<string>;

  /**
   * @description
   * Take in a prefab as the browser keeps it now, in place of what was known of it
   *
   * @param prefab - The prefab
   */
  readonly put: (prefab: IKnownPrefab) => void;

  /**
   * @description
   * Take note that a prefab the browser keeps cannot be read. What was known of it is forgotten.
   *
   * @param id - Its id
   */
  readonly fail: (id: string) => void;

  /**
   * @description
   * Forget a prefab the browser no longer keeps
   *
   * @param id - Its id
   */
  readonly forget: (id: string) => void;
}
