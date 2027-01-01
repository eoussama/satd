import type { TNullable, TPrettify } from "@eoussama/core";

import type { TAlignment, TFont, TOwnField, TScope } from "../enums/index.ts";
import type { TColor } from "./color.type.ts";
import type { TNamedColors } from "./palette.type.ts";
import type { IPreview } from "./preview.type.ts";
import type { TSettingLinks } from "./setting.type.ts";
import type { IVector2 } from "./vector.type.ts";



/**
 * @description
 * A TextDraw: what the game's client receives to draw one, in the game's own units,
 * and what the editor needs to tell one from another.
 * A box, a sprite and a model preview are this same record with other values.
 * The game holds its position, its letter size, its text size, and the rotation and the zoom of its model preview
 * as 32-bit floats. A TextDraw that is created or read from a document holds each as that float32,
 * which formatFloat32 writes as the decimal it stands for, and holds no number as a zero with a sign.
 */
export interface ITextDraw {

  /**
   * @description
   * What tells it from every other TextDraw in the editor.
   * It never changes, and the game never sees it.
   */
  readonly id: string;

  /**
   * @description
   * The Pawn variable it is exported as, and what the editor lists it under
   */
  readonly name: string;

  /**
   * @description
   * The id of the group it is in, or null when it is in none. The game never sees it either.
   */
  readonly group: TNullable<string>;

  /**
   * @description
   * Which part it is of what it stands in: of a copy of a prefab the id of the TextDraw in the prefab, and of something ready-made the name of the part.
   * It is left out for one that is none.
   */
  readonly part?: string;

  /**
   * @description
   * What of it was changed by hand, and follows neither the prefab nor the settings of what it is a part of. It is left out where that is nothing.
   */
  readonly own?: ReadonlyArray<TOwnField>;

  /**
   * @description
   * Whether it is made once for the server or once for each player
   */
  readonly scope: TScope;

  /**
   * @description
   * Its text as a script passes it, tokens such as ~r~ included.
   * For a sprite it names the texture, as library:texture.
   */
  readonly text: string;

  /**
   * @description
   * The x and y a script creates it at, in canvas units.
   * They can be negative or lie beyond the canvas.
   */
  readonly position: IVector2;

  /**
   * @description
   * The scale of its letters, the x and y TextDrawLetterSize takes
   */
  readonly letterSize: IVector2;

  /**
   * @description
   * The x and y TextDrawTextSize takes.
   * What they mean depends on the alignment and the font: where text wraps and its box ends,
   * how wide centered text is, how wide and tall a sprite or a model preview is, where a click lands.
   */
  readonly textSize: IVector2;

  /**
   * @description
   * The side its text is aligned to
   */
  readonly alignment: TAlignment;

  /**
   * @description
   * The color TextDrawColor takes: the color of its text, or what tints a sprite or a model preview
   */
  readonly color: TColor;

  /**
   * @description
   * Whether a box is drawn behind its text
   */
  readonly useBox: boolean;

  /**
   * @description
   * The color of its box
   */
  readonly boxColor: TColor;

  /**
   * @description
   * The size of its shadow, which the game keeps as a signed 8-bit number.
   * The game ignores it when there is an outline.
   */
  readonly shadow: number;

  /**
   * @description
   * The size of its outline, which the game keeps as a signed 8-bit number
   */
  readonly outline: number;

  /**
   * @description
   * The color TextDrawBackgroundColor takes: the color of its shadow or outline,
   * and what lies behind a model preview
   */
  readonly backgroundColor: TColor;

  /**
   * @description
   * Its font, which also decides whether it draws text, a sprite or a model preview
   */
  readonly font: TFont;

  /**
   * @description
   * Whether each letter takes its own width, rather than all of them the same
   */
  readonly proportional: boolean;

  /**
   * @description
   * Whether a player can click it
   */
  readonly selectable: boolean;

  /**
   * @description
   * What it shows as a model preview
   */
  readonly preview: IPreview;

  /**
   * @description
   * Which of its colors follow a color of a palette of the document. The color itself is always the number that is drawn, so whatever draws, measures
   * or exports it has nothing to know of this. It is left out where all of them are free.
   */
  readonly named?: TNamedColors;

  /**
   * @description
   * In a prefab, which of its settings its text and its colors take. The value itself is always there, as that of a color of a palette is.
   * It is left out where none takes one, and everywhere but in a prefab.
   */
  readonly settings?: TSettingLinks;
}

/**
 * @description
 * What a TextDraw is created from: its id, its name, and whatever differs from the defaults.
 * A model preview can be given in part.
 */
export type TTextDrawInit = TPrettify<
  & Pick<ITextDraw, "id" | "name">
  & Partial<Omit<ITextDraw, "id" | "name" | "preview">>
  & { readonly preview?: Partial<IPreview> }
>;
