import type { ICopyDifference } from "../prefab.type.ts";



/**
 * @description
 * Props of the PrefabChange component
 */
export interface IPrefabChangeProps {

  /**
   * @description
   * What was changed, in words
   */
  difference: ICopyDifference;

  /**
   * @description
   * Whether it can be put back now
   */
  available: boolean;

  /**
   * @description
   * Told that it is to be put back
   */
  onPutBack: () => void;
}
