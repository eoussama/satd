import type { TColor } from "@satd/model";

import type { TAsk } from "../../enums/ask.enum.ts";
import type { TShared } from "../../properties/mixed.helper.ts";
import type { IColorFollowing } from "../palette.type.ts";
import type { TGoalMaker } from "../sample.type.ts";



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
   * What the swatch that opens the picker says it does, as "Pick the text color", which is made of what the color is called unless given.
   * A name somebody gave is no word of the editor's, and has a sentence of its own that leaves it as it was typed.
   */
  action?: string | undefined;

  /**
   * @description
   * The color the field shows, or the mark that the things it edits do not share one
   */
  value: TShared<TColor>;

  /**
   * @description
   * What the color has to do with palettes. The field knows nothing of them unless it is given, as for a color no player sees.
   */
  following?: IColorFollowing | undefined;

  /**
   * @description
   * Whether the color is solid whatever is picked, as what a screen is filled with is, so that nothing asks how opaque it is
   */
  isSolid?: boolean | undefined;

  /**
   * @description
   * What the properties are asked for to open the picker from elsewhere, nothing unless given
   */
  asks?: TAsk | undefined;

  /**
   * @description
   * Which side of its swatch the picker opens on where there is room, the one where a line starts unless given, which is over the canvas for a field of the properties
   */
  side?: "bottom" | "inline-start" | undefined;

  /**
   * @description
   * Whether each color that is set is a step of the document, which undo and redo then go through from the picker as well. It is none unless given.
   */
  isStep?: boolean | undefined;

  /**
   * @description
   * Tells what a color is for that is taken from the canvas, which the picker offers with a pipette then. It does not where there is no canvas.
   */
  toGoal?: TGoalMaker | undefined;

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
