import type { TNullable } from "@eoussama/core";
import type { THudClient, THudPart } from "@satd/hud";
import type { TOverrides } from "@satd/keymap";
import type { TLanguage } from "@satd/language";
import type { TScope } from "@satd/model";
import type { TPawnTarget } from "@satd/pawn";

import type { ISize } from "@satd/viewport";
import type { TAlignTarget } from "../enums/align-target.enum.ts";
import type { TConfirmation } from "../enums/confirmation.enum.ts";
import type { THalf } from "../enums/half.enum.ts";
import type { TPanel } from "../enums/panel.enum.ts";
import type { TRulerUnit } from "../enums/ruler-unit.enum.ts";
import type { TSheetTab } from "../enums/sheet-tab.enum.ts";
import type { TSnapTarget } from "../enums/snap-target.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";
import type { TWheelAction } from "../enums/wheel-action.enum.ts";
import type { IBackground } from "./background.type.ts";
import type { IViewOptions } from "./view.type.ts";



/**
 * @description
 * How the user left a panel
 */
export interface IPanelSettings {

  /**
   * @description
   * How wide the panel is when it is open, in CSS pixels, within the widths it can have
   */
  readonly width: number;

  /**
   * @description
   * Whether the panel is collapsed, which leaves its room to the stage
   */
  readonly collapsed: boolean;
}

/**
 * @description
 * How the two halves of the side panel share its height
 */
export interface IHalvesSettings {

  /**
   * @description
   * How much of the height the properties have while both are open, from 0 to 1. The layers have the rest.
   */
  readonly share: number;

  /**
   * @description
   * The half that is collapsed to its header, or null while both are open. The other one is always open.
   */
  readonly collapsed: TNullable<THalf>;
}

/**
 * @description
 * How the canvas behaves under the pointer and the keyboard: what things catch on, how far a key moves them,
 * what the rulers count in and what the wheel does
 */
export interface ICanvasSettings {

  /**
   * @description
   * How near something has to come to what it can catch on for it to snap there, in CSS pixels of the display,
   * from SNAP_THRESHOLD_MIN to SNAP_THRESHOLD_MAX. It is a distance on the display, so it is as far at every zoom.
   */
  readonly snapThreshold: number;

  /**
   * @description
   * What something that is moved or resized can catch on while snapping is on
   */
  readonly snapTargets: Readonly<Record<TSnapTarget, boolean>>;

  /**
   * @description
   * How far an arrow key moves what is selected, in canvas units, from STEP_MIN to STEP_MAX
   */
  readonly nudge: number;

  /**
   * @description
   * How far an arrow key moves what is selected with Shift held, in canvas units, from STEP_MIN to STEP_MAX
   */
  readonly bigNudge: number;

  /**
   * @description
   * Whether the position of what is dragged is rounded, so that a drag leaves numbers a script can be read with
   */
  readonly round: boolean;

  /**
   * @description
   * The step a dragged position is rounded to while rounding is on, in canvas units, from STEP_MIN to STEP_MAX
   */
  readonly roundStep: number;

  /**
   * @description
   * What several selected TextDraws are aligned to and spread over
   */
  readonly alignTo: TAlignTarget;

  /**
   * @description
   * The units the rulers count in
   */
  readonly rulerUnit: TRulerUnit;

  /**
   * @description
   * What turning the wheel over the canvas does by itself
   */
  readonly wheel: TWheelAction;
}

/**
 * @description
 * What the editor looks like, what it starts new things with, what its panels show, and what it asks before doing
 */
export interface IEditorSettings {

  /**
   * @description
   * The language the editor speaks, or null to speak the one of the browser. What a user writes has nothing to do with it.
   */
  readonly language: TNullable<TLanguage>;

  /**
   * @description
   * The colors the editor has: dark, light, or the ones of the system. What the game shows has none of them.
   */
  readonly theme: TTheme;

  /**
   * @description
   * The target screen a new project starts with: the resolution the game's screen is laid out at, in pixels.
   * A project keeps its own from then on.
   */
  readonly screen: ISize;

  /**
   * @description
   * The server the code of a new project is written for. A project keeps its own from then on.
   */
  readonly server: TPawnTarget;

  /**
   * @description
   * What lies behind the TextDraws of a new project. A project keeps its own from then on.
   */
  readonly background: IBackground;

  /**
   * @description
   * The scope a new TextDraw starts with
   */
  readonly scope: TScope;

  /**
   * @description
   * Whether the properties panel shows, grayed out, the properties the game ignores for what is selected.
   * They are left out of it otherwise.
   */
  readonly showIgnored: boolean;

  /**
   * @description
   * What the panel of the text shows: the text, or the Pawn code the document is exported as
   */
  readonly sheetTab: TSheetTab;

  /**
   * @description
   * What the editor asks before doing
   */
  readonly confirmations: Readonly<Record<TConfirmation, boolean>>;
}

/**
 * @description
 * What the editor shows over the game's screen of what the game and SA-MP show there. It is only a sight to lay a screen out around:
 * nothing of it is in the project, in its code or in what is counted.
 */
export interface IHudSettings {

  /**
   * @description
   * Which parts show
   */
  readonly parts: Readonly<Record<THudPart, boolean>>;

  /**
   * @description
   * The client the parts are shown as, which decides the shape of the map
   */
  readonly client: THudClient;

  /**
   * @description
   * How many lines the chat has, from 10 to 20, which a player sets with /pagesize
   */
  readonly chatLines: number;

  /**
   * @description
   * Whether the chat shows as it does while a player types, with the line they type in under it
   */
  readonly typing: boolean;
}

/**
 * @description
 * The user's settings: how they left the editor, apart from any project.
 * They are kept in the browser as they change, and read back when the editor opens.
 */
export interface ISettings {

  /**
   * @description
   * The version of the format the settings are in, which tells settings an older build kept from the ones this build reads
   */
  readonly version: 1;

  /**
   * @description
   * How each panel was left
   */
  readonly panels: Readonly<Record<TPanel, IPanelSettings>>;

  /**
   * @description
   * How the properties and the layers share the height of the side panel
   */
  readonly halves: IHalvesSettings;

  /**
   * @description
   * The view options as they were left. The view store holds the ones in use, and keeps them here as they change.
   */
  readonly view: IViewOptions;

  /**
   * @description
   * How the canvas behaves
   */
  readonly canvas: ICanvasSettings;

  /**
   * @description
   * What the editor looks like, what it starts new things with, what its panels show, and what it asks before doing
   */
  readonly editor: IEditorSettings;

  /**
   * @description
   * What shows over the game's screen of what the game and SA-MP show there
   */
  readonly hud: IHudSettings;

  /**
   * @description
   * The user's own shortcuts: every shortcut they left a command with, under the id of each command they changed.
   * A command that is not there keeps its defaults.
   */
  readonly shortcuts: TOverrides;
}
