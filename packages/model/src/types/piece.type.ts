import type { EPieceValue, TPieceKind, TPieceSetting } from "../enums/index.ts";
import type { TNamedColors } from "./palette.type.ts";
import type { TSettingLinks } from "./setting.type.ts";
import type { IVector2 } from "./vector.type.ts";



/**
 * @description
 * What a setting of something ready-made is set to: a color, a number, a text, or the name of a choice
 */
export type TPieceValue = number | string;

/**
 * @description
 * What all that can be set on something ready-made is set to. It has every setting of its kind, and none of another.
 */
export type TPieceValues = Readonly<Partial<Record<TPieceSetting, TPieceValue>>>;

/**
 * @description
 * What every setting says of itself
 */
interface IPieceSettingBase {

  /**
   * @description
   * What a file and the text call it
   */
  readonly key: TPieceSetting;
}

/**
 * @description
 * A setting that is a color
 */
export interface IPieceColorSetting extends IPieceSettingBase {

  /**
   * @description
   * What tells it from the other kinds of settings
   */
  readonly kind: typeof EPieceValue.COLOR;

  /**
   * @description
   * What it starts as
   */
  readonly initial: number;
}

/**
 * @description
 * A setting that is a text
 */
export interface IPieceTextSetting extends IPieceSettingBase {

  /**
   * @description
   * What tells it from the other kinds of settings
   */
  readonly kind: typeof EPieceValue.TEXT;

  /**
   * @description
   * What it starts as
   */
  readonly initial: string;
}

/**
 * @description
 * A setting that is a number
 */
export interface IPieceNumberSetting extends IPieceSettingBase {

  /**
   * @description
   * What tells it from the other kinds of settings
   */
  readonly kind: typeof EPieceValue.NUMBER;

  /**
   * @description
   * What it starts as
   */
  readonly initial: number;

  /**
   * @description
   * The least it can be
   */
  readonly least: number;

  /**
   * @description
   * The most it can be
   */
  readonly most: number;

  /**
   * @description
   * How far one step goes
   */
  readonly step: number;

  /**
   * @description
   * Whether it is a count, and never lies between two numbers
   */
  readonly isWhole: boolean;
}

/**
 * @description
 * A setting that is one of a few values
 */
export interface IPieceChoiceSetting extends IPieceSettingBase {

  /**
   * @description
   * What tells it from the other kinds of settings
   */
  readonly kind: typeof EPieceValue.CHOICE;

  /**
   * @description
   * What it starts as
   */
  readonly initial: TPieceValue;

  /**
   * @description
   * What there is to choose from, in the order it is offered
   */
  readonly choices: ReadonlyArray<TPieceValue>;
}

/**
 * @description
 * Something that can be set on what comes ready-made
 */
export type TPieceSettingInfo = IPieceChoiceSetting | IPieceColorSetting | IPieceNumberSetting | IPieceTextSetting;

/**
 * @description
 * The screen something ready-made is made for, in pixels: its corners are round there, and its lines are as thick on every side
 */
export interface IPieceScreen {

  /**
   * @description
   * How wide it is
   */
  readonly width: number;

  /**
   * @description
   * How high it is
   */
  readonly height: number;
}

/**
 * @description
 * What something ready-made is laid out from: its TextDraws are whatever the recipe of its kind makes of this
 */
export interface IPieceShape {

  /**
   * @description
   * What it is
   */
  readonly kind: TPieceKind;

  /**
   * @description
   * The version of the recipe it was made with. A recipe that was ever used stays as it is, so nothing that was made moves with another version of the editor.
   */
  readonly version: number;

  /**
   * @description
   * Where its frame starts, in canvas units, each held in 32 bits
   */
  readonly place: IVector2;

  /**
   * @description
   * How large its frame is, in canvas units, each held in 32 bits
   */
  readonly size: IVector2;

  /**
   * @description
   * The screen it is made for
   */
  readonly screen: IPieceScreen;

  /**
   * @description
   * What it is set to
   */
  readonly values: TPieceValues;

  /**
   * @description
   * Which of the colors it is set to follow a color of a palette of the document. The color itself is always there as its number.
   * It is left out where all of them are free.
   */
  readonly named?: TNamedColors<string>;
}

/**
 * @description
 * What makes a group something ready-made: what it is laid out from, and what of the group as a whole is its own.
 * Each TextDraw in it says by itself which part of it that is, and what of it was changed by hand. It follows nothing outside of the document.
 */
export interface IPiece extends IPieceShape {

  /**
   * @description
   * The parts that were taken out of it
   */
  readonly without: ReadonlyArray<string>;

  /**
   * @description
   * Whether its parts were put in another order than the recipe has, or into groups of their own
   */
  readonly isArranged: boolean;

  /**
   * @description
   * In a prefab, which of the settings of that give what it is set to. The values themselves are always there.
   * It is left out where none does, and everywhere but in a prefab.
   */
  readonly settings?: TSettingLinks<TPieceSetting>;
}
