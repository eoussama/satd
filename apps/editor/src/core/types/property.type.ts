import type { ITextDraw, TColor, TColorField as TColorKey } from "@satd/model";

import type { TProperty } from "../enums/property.enum.ts";
import type { INumberLimits } from "./number.type.ts";



/**
 * @description
 * One value of a TextDraw as a field edits it: what the field is called, what a change of it is called, and how it is read and written
 */
export interface IField<T> {

  /**
   * @description
   * The property the value is of, which says whether the game reads it for a TextDraw
   */
  readonly property: TProperty;

  /**
   * @description
   * Check if the value is one of a TextDraw of this kind, where the property is two things: what a text says, and the texture a sprite names.
   * It is one of every kind that reads the property unless given.
   *
   * @param textdraw - The TextDraw
   * @returns True if it is, false otherwise
   */
  readonly isOf?: (textdraw: ITextDraw) => boolean;

  /**
   * @description
   * What the field is called, in full, for whoever does not see what it stands beside: "Position X"
   */
  readonly title: string;

  /**
   * @description
   * What a change of the value is called, for undo to say: "Move"
   */
  readonly action: string;

  /**
   * @description
   * Read the value from a TextDraw
   *
   * @param textdraw - The TextDraw to read
   * @returns The value
   */
  readonly read: (textdraw: ITextDraw) => T;

  /**
   * @description
   * Make a TextDraw with another value, and everything else as it was
   *
   * @param textdraw - The TextDraw to change
   * @param value - The value it is to have
   * @returns The changed TextDraw
   */
  readonly write: (textdraw: ITextDraw, value: T) => ITextDraw;
}

/**
 * @description
 * A number of a TextDraw as a field edits it
 */
export interface INumberField extends IField<number>, INumberLimits {

  /**
   * @description
   * What the field is called beside the number, in a letter or two: "X"
   */
  readonly label: string;

  /**
   * @description
   * How much an arrow key, a notch of the wheel or a pixel of a scrub adds to the number
   */
  readonly step: number;
}

/**
 * @description
 * A color of a TextDraw as a field edits it
 */
export interface IColorField extends IField<TColor> {

  /**
   * @description
   * Which of its colors it is, by the name under which it says that it follows a color of a palette
   */
  readonly key: TColorKey;
}

/**
 * @description
 * Something of a TextDraw that is on or off, as a field edits it
 */
export type TToggleField = IField<boolean>;

/**
 * @description
 * What one of the two values of the text size means for a TextDraw
 */
export interface ITextSizeAxis {

  /**
   * @description
   * What the value is, in a word or two: "Right edge"
   */
  readonly label: string;

  /**
   * @description
   * What the game does with the value, in a sentence
   */
  readonly hint: string;
}

/**
 * @description
 * What the two values of the text size mean for a TextDraw, which depends on its font and its alignment
 */
export interface ITextSizeMeaning {

  /**
   * @description
   * What the x of the text size means
   */
  readonly x: ITextSizeAxis;

  /**
   * @description
   * What the y of the text size means
   */
  readonly y: ITextSizeAxis;
}
