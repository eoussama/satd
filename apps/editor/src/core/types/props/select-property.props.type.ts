import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * One of the values a select offers
 */
export interface ISelectOption<T> {

  /**
   * @description
   * The value
   */
  readonly value: T;

  /**
   * @description
   * What the value is called
   */
  readonly label: string;

  /**
   * @description
   * What the values it is listed with are called together, for a select that lists its values in groups
   */
  readonly group?: string;
}

/**
 * @description
 * Props of the SelectProperty component
 */
export interface ISelectPropertyProps<T> {

  /**
   * @description
   * What the select is called, for whoever does not see what it stands beside
   */
  title: string;

  /**
   * @description
   * The value the select shows, or the mark that the things it edits do not share one
   */
  value: TShared<T>;

  /**
   * @description
   * The values the select offers, in the order they are listed. Those of one group follow one another.
   */
  options: ReadonlyArray<ISelectOption<T>>;

  /**
   * @description
   * Called with the value that is picked
   *
   * @param value - The value
   */
  onChange: (value: T) => void;
}
