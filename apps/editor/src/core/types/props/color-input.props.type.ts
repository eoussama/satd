import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";

import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * What the field a color is typed in has to do with palettes, where the color can follow one of them
 */
export interface IColorNames {

  /**
   * @description
   * What the color follows, or null for one that is free
   */
  readonly named: TNullable<INamedColor>;

  /**
   * @description
   * What that is called, or null for a color that is free
   */
  readonly name: TNullable<string>;

  /**
   * @description
   * Read the name of a color of a palette from what is typed
   *
   * @param text - What is typed
   * @returns What is to be followed, or null where it is no name of any
   */
  readonly read: (text: string) => TNullable<INamedColor>;

  /**
   * @description
   * Have the color follow what was typed by its name
   *
   * @param named - What it is to follow
   */
  readonly onFollow: (named: INamedColor) => void;

  /**
   * @description
   * Whether there is any color that could have been typed by its name
   */
  readonly hasAny: boolean;
}

/**
 * @description
 * Props of the ColorInput component
 */
export interface IColorInputProps {

  /**
   * @description
   * What the color is called, for whoever does not see what the field stands beside
   */
  title: string;

  /**
   * @description
   * The color the field shows, or the mark that the things it edits do not share one
   */
  value: TShared<TColor>;

  /**
   * @description
   * What the color has to do with palettes. No name is typed in the field unless it is given.
   */
  names?: IColorNames | undefined;

  /**
   * @description
   * Whether the field has the keys first in what it is in
   */
  isFirst?: boolean;

  /**
   * @description
   * What else the field is styled with
   */
  className?: string;

  /**
   * @description
   * Called with the color that was typed
   *
   * @param color - The color
   */
  onSet: (color: TColor) => void;
}
