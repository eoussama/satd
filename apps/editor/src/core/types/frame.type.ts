import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { IGuide } from "@satd/snap";
import type { ICamera, IPoint, ISize } from "@satd/viewport";

import type { TRulerUnit } from "../enums/ruler-unit.enum.ts";
import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IBackdropPicture, IBackground } from "./background.type.ts";
import type { IHudImage } from "./hud.type.ts";
import type { IScreenLayout } from "./layout.type.ts";
import type { IGuideState } from "./state/guide-state.type.ts";
import type { IDistances, IDragView } from "./tool.type.ts";
import type { ITyped } from "./typing.type.ts";
import type { IViewOptions } from "./view.type.ts";



/**
 * @description
 * What the content of the stage is painted from: the document, how it is looked at, and the canvas it is painted on.
 * It is a picture of the stores taken when a frame is drawn, and nothing of it changes afterward.
 */
export interface IContentFrame {

  /**
   * @description
   * The document to paint
   */
  readonly document: IDocument;

  /**
   * @description
   * The ids of the TextDraws that are hidden in the editor, which are not painted
   */
  readonly hidden: ReadonlySet<string>;

  /**
   * @description
   * Where the game puts each TextDraw of the document on the target screen, and what it paints for those that are shown.
   * It is another layout whenever the TextDraws, what is hidden, the widths of the glyphs or the target screen change.
   */
  readonly layout: IScreenLayout;

  /**
   * @description
   * The view the TextDraws are shown in: as the game draws them, or in outline
   */
  readonly mode: TViewMode;

  /**
   * @description
   * The revision the textures of the game are at, which goes up as textures arrive or are let go of.
   * What was painted with the textures of another revision is painted again.
   */
  readonly revision: number;

  /**
   * @description
   * What the game's screen shows behind the TextDraws
   */
  readonly background: IBackground;

  /**
   * @description
   * The picture the project is laid over, or null when it has none. It shows while the background is a picture.
   */
  readonly picture: TNullable<IBackdropPicture>;

  /**
   * @description
   * What shows of the HUD of the game and of SA-MP, in the order it is drawn. What the game shows lies between the background and the TextDraws,
   * and what SA-MP shows lies over all of them.
   */
  readonly hud: ReadonlyArray<IHudImage>;

  /**
   * @description
   * The camera the document is looked at from, as the view store has it: in world units and CSS pixels
   */
  readonly camera: ICamera;

  /**
   * @description
   * The target screen, in pixels. The game's screen lies in the world from the origin, as large as it.
   */
  readonly screen: ISize;

  /**
   * @description
   * How large the canvas is, in device pixels, which are the pixels it is painted in
   */
  readonly pixels: ISize;

  /**
   * @description
   * How many device pixels a CSS pixel takes
   */
  readonly ratio: number;
}

/**
 * @description
 * What a whole frame of the stage is drawn from: the content, and what the overlay shows over it
 */
export interface IFrame extends IContentFrame {

  /**
   * @description
   * The view options, which say whether the grid and the rulers are drawn and how large the grid is
   */
  readonly options: IViewOptions;

  /**
   * @description
   * The guides that show, where they are in canvas units: those of the document, or none while they are hidden
   */
  readonly guides: ReadonlyArray<IGuide>;

  /**
   * @description
   * Which guide is selected, which the pointer is over, and the one that shows somewhere else than the document has it
   */
  readonly guiding: Pick<IGuideState, "hovered" | "moved" | "selected">;

  /**
   * @description
   * The units the rulers count in, as the settings have them
   */
  readonly rulerUnit: TRulerUnit;

  /**
   * @description
   * Where the pointer is over the stage, in CSS pixels from its top left corner, or null while it is not over it
   */
  readonly cursor: TNullable<IPoint>;

  /**
   * @description
   * The ids of the selected TextDraws, each of which is framed unless it is hidden
   */
  readonly selection: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the groups that are selected as one, each of which has one frame around all that shows of it
   */
  readonly selectedGroups: ReadonlyArray<string>;

  /**
   * @description
   * The id of the TextDraw the pointer is over, on the canvas or in the list of layers, or null while it is over none
   */
  readonly hovered: TNullable<string>;

  /**
   * @description
   * The id of the group the pointer is over as one, or null while it is over none
   */
  readonly hoveredGroup: TNullable<string>;

  /**
   * @description
   * The ids of the TextDraws that are locked in the editor, which have no handles
   */
  readonly locked: ReadonlySet<string>;

  /**
   * @description
   * Whether what is selected has its handles, which it has not while a tool is taken up that leaves it alone, and while a text is typed
   */
  readonly hasHandles: boolean;

  /**
   * @description
   * What shows how far what is selected is from what is pointed at, or null while nothing is measured
   */
  readonly distances: TNullable<IDistances>;

  /**
   * @description
   * What a drag on the canvas shows, or null while there is none
   */
  readonly drag: TNullable<IDragView>;

  /**
   * @description
   * The text that is typed right on the canvas, with its caret, or null while none is
   */
  readonly typing: TNullable<ITyped>;
}

/**
 * @description
 * Which canvases of the stage no longer show what they should, and are to be drawn again
 */
export interface IStale {

  /**
   * @description
   * Whether the content canvas is to be drawn again: the surround, the game's screen and the TextDraws
   */
  readonly content: boolean;

  /**
   * @description
   * Whether the client canvas is to be drawn again, which has what SA-MP shows over the TextDraws
   */
  readonly client: boolean;

  /**
   * @description
   * Whether the overlay canvas is to be drawn again: the grid, the guides, the frames of what is selected or pointed at, the handles,
   * what a drag shows, the caret of a text that is typed, the rulers and the marks of the cursor
   */
  readonly overlay: boolean;
}
