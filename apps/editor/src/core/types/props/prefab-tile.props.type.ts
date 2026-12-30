import type { IKnownPrefab } from "../prefab.type.ts";



/**
 * @description
 * Props of the PrefabTile component
 */
export interface IPrefabTileProps {

  /**
   * @description
   * The prefab
   */
  prefab: IKnownPrefab;

  /**
   * @description
   * Whether it is the one that is picked
   */
  selected: boolean;

  /**
   * @description
   * Whether the Tab key stops at it. The arrow keys go to the others.
   */
  isStop: boolean;

  /**
   * @description
   * Told that it was picked
   */
  onPick: () => void;

  /**
   * @description
   * Told that its picture was pressed, which can go on to be dragged out
   *
   * @param press - The press
   */
  onHold: (press: PointerEvent) => void;

  /**
   * @description
   * Told that its own tab is on from now on
   */
  onLeave: () => void;
}
