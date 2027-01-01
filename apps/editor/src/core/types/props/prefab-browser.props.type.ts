import type { TNullable } from "@eoussama/core";

import type { ITypedAhead } from "../ahead.type.ts";
import type { TPut } from "../prefab.type.ts";



/**
 * @description
 * Props of the PrefabBrowser component
 */
export interface IPrefabBrowserProps {

  /**
   * @description
   * What is picked: something ready-made, or a prefab, or null while nothing is
   */
  value: TNullable<TPut>;

  /**
   * @description
   * What was typed in the search before it was loaded, if it was not there at once
   */
  ahead?: ITypedAhead;

  /**
   * @description
   * Told what was picked
   *
   * @param put - What was picked
   */
  onPick: (put: TPut) => void;

  /**
   * @description
   * Told that a picture was pressed, which can go on to be dragged out
   *
   * @param put - What it is of
   * @param press - The press
   */
  onHold: (put: TPut, press: PointerEvent) => void;

  /**
   * @description
   * Told that something else of the editor shows from now on, for what the browser is in to give way to it
   */
  onLeave: () => void;
}
