import type { TNullable } from "@eoussama/core";



/**
 * @description
 * Props of the LayerSearch component
 */
export interface ILayerSearchProps {

  /**
   * @description
   * What is searched for, which is empty when nothing is
   */
  search: string;

  /**
   * @description
   * How many TextDraws are found, or null when nothing is searched for
   */
  found: TNullable<number>;

  /**
   * @description
   * Called with what is searched for from now on
   *
   * @param text - What is typed, or nothing to show all of the list
   */
  onSearch: (text: string) => void;

  /**
   * @description
   * Called to go on in the list with the keys
   *
   * @param picks - Whether the first of what is found is selected, and not only gone to
   */
  onEnter: (picks: boolean) => void;
}
