import type { TNullable } from "@eoussama/core";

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
   * Why it cannot be put back now, or null when it can
   */
  problem: TNullable<string>;

  /**
   * @description
   * What putting it back does, in a sentence
   */
  hint: string;

  /**
   * @description
   * Told that it is to be put back
   */
  onPutBack: () => void;
}
