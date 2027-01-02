import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";
import type { ICamera, IRect, ISize } from "@satd/viewport";

import type { IBackdropPicture, IBackground } from "./background.type.ts";
import type { ICustomState } from "./state/custom-state.type.ts";
import type { IDocumentState } from "./state/document-state.type.ts";
import type { IExportState } from "./state/export-state.type.ts";
import type { IIssuesState } from "./state/issues-state.type.ts";
import type { ILayersState } from "./state/layers-state.type.ts";
import type { IProjectState } from "./state/project-state.type.ts";
import type { ISheetState } from "./state/sheet-state.type.ts";



/**
 * @description
 * How a project is looked at, as the view store has it while the tab of the project is on
 */
export interface ITabView {

  /**
   * @description
   * The camera the document is looked at from
   */
  readonly camera: ICamera;

  /**
   * @description
   * The target screen, in pixels
   */
  readonly screen: ISize;

  /**
   * @description
   * What the game's screen shows behind the TextDraws
   */
  readonly background: IBackground;

  /**
   * @description
   * The color what a player points at takes
   */
  readonly hoverColor: TColor;

  /**
   * @description
   * Which color of a palette that follows, or null where it follows none
   */
  readonly hoverNamed: TNullable<INamedColor>;

  /**
   * @description
   * Where the stage was in the window and how large it was, which the camera goes by
   */
  readonly stage: IRect;

  /**
   * @description
   * Whether the camera showed the game's screen whole, as a project nobody moved the view of does.
   * It is fitted again to the stage as it is by then.
   */
  readonly isFitted: boolean;
}

/**
 * @description
 * Everything a window has of a project that is open. It is what the stores hold while its tab is on, read from them as it is left
 * and put back as it is gone to: each part is only another reference then, however large the project is.
 * This is the one place that says what is of a project. What is not here is of the window: the settings, the game's files,
 * the clipboard, the panels, the command menu and what is asked.
 */
export interface ITabWork {

  /**
   * @description
   * The document with its whole history, and what is selected, hidden and locked in it
   */
  readonly document: Readonly<Pick<IDocumentState, "hidden" | "history" | "locked" | "selectedGroups" | "selection">>;

  /**
   * @description
   * How it is looked at
   */
  readonly view: ITabView;

  /**
   * @description
   * Its custom models, and how each stands in this browser
   */
  readonly customs: Readonly<Pick<ICustomState, "customs" | "statuses">>;

  /**
   * @description
   * How it is exported
   */
  readonly exported: Readonly<Pick<IExportState, "area" | "settings">>;

  /**
   * @description
   * The text it is written as
   */
  readonly sheet: Readonly<Pick<ISheetState, "asked" | "behind" | "caret" | "draft" | "isLeft" | "kept" | "note" | "said" | "typed">>;

  /**
   * @description
   * How it is kept, the file it is tied to, whether another window has it, and what is kept of the prefab it is, when it is one
   */
  readonly project: Readonly<Pick<IProjectState, "away" | "failure" | "file" | "kept" | "prefab" | "status">>;

  /**
   * @description
   * The rows of the list of layers the keyboard and Shift count from
   */
  readonly layers: Readonly<Pick<ILayersState, "active" | "anchor" | "roamed">>;

  /**
   * @description
   * The id of the guide that is selected in it, or null while none is
   */
  readonly guide: TNullable<string>;

  /**
   * @description
   * What is wrong with it
   */
  readonly issues: Readonly<Pick<IIssuesState, "issues" | "severities">>;

  /**
   * @description
   * The picture it is laid over, or null while it has none
   */
  readonly picture: TNullable<IBackdropPicture>;

  /**
   * @description
   * What parts of the editor keep of it beside the stores, such as where its text was scrolled to,
   * each under the name of the part (core/tabs/keeper.helper.ts)
   */
  readonly beside: ReadonlyMap<string, unknown>;
}

/**
 * @description
 * A project that is open in this window, on a tab of its own
 */
export interface ITab {

  /**
   * @description
   * The id of the project, which tells the tab from the others: a project is open once
   */
  readonly id: string;

  /**
   * @description
   * What the project is called. The one whose tab is on is called what its document says, which this may be behind of.
   */
  readonly name: string;

  /**
   * @description
   * What the window has of the project while its tab is not on. It is null for the one that is on, which the stores hold,
   * and for one nobody has gone to since the window opened, which is read from the browser then.
   */
  readonly work: TNullable<ITabWork>;

  /**
   * @description
   * Whether the file of a project that was not read yet was behind as the window last had it
   */
  readonly isBehind: boolean;

  /**
   * @description
   * Whether another window has a project that was not read yet
   */
  readonly isAway: boolean;

  /**
   * @description
   * Whether the browser was never given a project that was not read yet to keep, as a new one nobody changed
   */
  readonly isNew: boolean;

  /**
   * @description
   * Whether the tab is pinned: the pinned ones stand before all others, in the order they were pinned, and none is closed until it is unpinned
   */
  readonly isPinned: boolean;

  /**
   * @description
   * Whether the tab shows the start page over its project, which is a new one nobody did anything with yet. Only a tab that does says so.
   */
  readonly isStart?: boolean;
}

/**
 * @description
 * A project whose tab was closed, for as long as it can be opened again in its place
 */
export interface IClosedTab extends Pick<ITab, "id" | "name" | "work"> {

  /**
   * @description
   * How many tabs stood before it
   */
  readonly index: number;

  /**
   * @description
   * When the browser last kept it as far as this window knew, in milliseconds since the first of January 1970, or 0 when it never did.
   * What the window has of it is only put back while the browser keeps no other version.
   */
  readonly keptAt: number;
}

/**
 * @description
 * What the browser keeps of a tab, for the next time the window opens
 */
export interface ITabRecord extends Pick<ITab, "id" | "isAway" | "isBehind" | "isNew" | "isPinned" | "isStart" | "name"> {}

/**
 * @description
 * What the browser keeps of the tabs of a window
 */
export interface ITabsRecord {

  /**
   * @description
   * The tabs, from the first to the last
   */
  readonly tabs: ReadonlyArray<ITabRecord>;

  /**
   * @description
   * The tabs that were closed, the one closed last at the end
   */
  readonly closed: ReadonlyArray<Pick<IClosedTab, "id" | "index" | "name">>;
}
