import type { TColor } from "@satd/model";

import type { TAsk } from "../../enums/ask.enum.ts";
import type { TShared } from "../../properties/mixed.helper.ts";



/**
 * @description
 * Props of the ColorField component
 */
export interface IColorFieldProps {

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
   * What the properties are asked for to open the picker from elsewhere, nothing unless given
   */
  asks?: TAsk | undefined;

  /**
   * @description
   * Which side of its swatch the picker opens on where there is room, the left unless given, which is over the canvas for a field of the properties
   */
  side?: "bottom" | "left" | undefined;

  /**
   * @description
   * Called with a color set in one go: typed, picked with a key, or picked from the game's colors
   *
   * @param color - The color to set
   */
  onSet: (color: TColor) => void;

  /**
   * @description
   * Called when a drag over the picker begins: a change made little by little, that one undo is to take back
   */
  onDragStart: () => void;

  /**
   * @description
   * Called with the color a drag over the picker is at, as it moves on
   *
   * @param color - The color
   */
  onDrag: (color: TColor) => void;

  /**
   * @description
   * Called when a drag over the picker ends
   *
   * @param keep - Whether what it changed is kept
   */
  onDragEnd: (keep: boolean) => void;
}
