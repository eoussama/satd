import type { TNullable } from "@eoussama/core";

import type { ITypedAhead } from "../ahead.type.ts";
import type { IKnownPrefab } from "../prefab.type.ts";



/**
 * @description
 * Props of the PrefabBrowser component
 */
export interface IPrefabBrowserProps {

  /**
   * @description
   * The id of the prefab that is picked, or null while none is
   */
  value: TNullable<string>;

  /**
   * @description
   * What was typed in the search before it was loaded, if it was not there at once
   */
  ahead?: ITypedAhead;

  /**
   * @description
   * Told which prefab was picked
   *
   * @param prefab - The prefab
   */
  onPick: (prefab: IKnownPrefab) => void;

  /**
   * @description
   * Told that the picture of a prefab was pressed, which can go on to be dragged out
   *
   * @param prefab - The prefab
   * @param press - The press
   */
  onHold: (prefab: IKnownPrefab, press: PointerEvent) => void;

  /**
   * @description
   * Told that something else of the editor shows from now on, for what the browser is in to give way to it
   */
  onLeave: () => void;
}
