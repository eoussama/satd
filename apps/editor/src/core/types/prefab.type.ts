import type { IPrefab } from "@satd/prefab";

import type { ICustomEntry } from "./custom.type.ts";



/**
 * @description
 * A prefab as this browser knows it: what a copy follows, and the custom models that are in it, which come along to a project it is put into
 */
export interface IKnownPrefab extends IPrefab {

  /**
   * @description
   * The custom models of the prefab, each with the names and the hashes of its two files
   */
  readonly customs: ReadonlyArray<ICustomEntry>;
}
