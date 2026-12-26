import type { ISearch } from "../../command-menu/match.helper.ts";
import type { IMenuItem } from "../menu.type.ts";



/**
 * @description
 * Props of the MenuRow component
 */
export interface IMenuRowProps {

  /**
   * @description
   * The id of the row in the page, by which the field says which one is on
   */
  id: string;

  /**
   * @description
   * What the row is of
   */
  item: IMenuItem;

  /**
   * @description
   * What is searched for, for the letters that answer to it to be marked, or null when none are to be
   */
  search: ISearch | null;

  /**
   * @description
   * What the heading over the row says, which the row does not say again
   */
  heading: string | null;

  /**
   * @description
   * Whether the row is the one that is on
   */
  active: boolean;

  /**
   * @description
   * Whether the row is the value that is set now
   */
  chosen: boolean;

  /**
   * @description
   * Which row it is, counted from 0
   */
  index: number;

  /**
   * @description
   * How many rows there are
   */
  count: number;

  /**
   * @description
   * How far the row is from the top of the list, in CSS pixels
   */
  top: number;

  /**
   * @description
   * Take the row as the one that is on
   *
   * @param index - Which row it is
   */
  onPoint: (index: number) => void;

  /**
   * @description
   * Do what the row does
   *
   * @param index - Which row it is
   */
  onChoose: (index: number) => void;
}
