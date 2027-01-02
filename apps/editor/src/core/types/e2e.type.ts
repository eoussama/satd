import type { useCursorStore } from "../../state/cursor.state.ts";
import type { useDialogStore } from "../../state/dialog.state.ts";
import type { useDocumentStore } from "../../state/document.state.ts";
import type { useGameStore } from "../../state/game.state.ts";
import type { useGuideStore } from "../../state/guide.state.ts";
import type { useHelpStore } from "../../state/help.state.ts";
import type { useHoverStore } from "../../state/hover.state.ts";
import type { useIssuesStore } from "../../state/issues.state.ts";
import type { useLayersStore } from "../../state/layers.state.ts";
import type { usePaletteStore } from "../../state/palette.state.ts";
import type { usePrefabStore } from "../../state/prefab.state.ts";
import type { useProjectStore } from "../../state/project.state.ts";
import type { useScriptStore } from "../../state/script.state.ts";
import type { useSettingsStore } from "../../state/settings.state.ts";
import type { useSheetStore } from "../../state/sheet.state.ts";
import type { useTabsStore } from "../../state/tabs.state.ts";
import type { useTypingStore } from "../../state/typing.state.ts";
import type { useViewStore } from "../../state/view.state.ts";
import type { readGuideList } from "../guide/change.helper.ts";
import type { TPaletteMaker } from "./palette.type.ts";



/**
 * @description
 * What the build made for the end-to-end tests hands them: the stores of the editor, to read and to change.
 * A test drives the editor like a user and then reads what no pixel tells exactly, such as where the camera is.
 */
export interface IE2eHook {

  /**
   * @description
   * The store of the document being edited
   */
  readonly document: typeof useDocumentStore;

  /**
   * @description
   * The store of the view
   */
  readonly view: typeof useViewStore;

  /**
   * @description
   * The store of where the pointer is over the stage
   */
  readonly cursor: typeof useCursorStore;

  /**
   * @description
   * The store of the TextDraw the pointer is over
   */
  readonly hover: typeof useHoverStore;

  /**
   * @description
   * The store of the guide that is selected, pointed at or moved
   */
  readonly guide: typeof useGuideStore;

  /**
   * @description
   * Reads the guides of the project, which the document does not say
   */
  readonly readGuides: typeof readGuideList;

  /**
   * @description
   * The store of what is wrong with the document
   */
  readonly issues: typeof useIssuesStore;

  /**
   * @description
   * The store of the layers panel
   */
  readonly layers: typeof useLayersStore;

  /**
   * @description
   * The store of the user's settings
   */
  readonly settings: typeof useSettingsStore;

  /**
   * @description
   * The store of the text the document is written as
   */
  readonly sheet: typeof useSheetStore;

  /**
   * @description
   * The store of the Pawn code the project is exported as
   */
  readonly script: typeof useScriptStore;

  /**
   * @description
   * The store of the project being edited, as far as keeping it goes
   */
  readonly project: typeof useProjectStore;

  /**
   * @description
   * The palettes of the browser
   */
  readonly palette: typeof usePaletteStore;

  /**
   * @description
   * Change a palette wherever it is used, as one step of the project that is on
   *
   * @param id - The id of the palette
   * @param make - Makes the changed palette
   * @returns A promise that settles with whether it was changed
   */
  readonly changePalette: (id: string, make: TPaletteMaker) => Promise<boolean>;

  /**
   * @description
   * The prefabs of the browser
   */
  readonly prefab: typeof usePrefabStore;

  /**
   * @description
   * The store of the projects that are open, each on a tab of its own
   */
  readonly tabs: typeof useTabsStore;

  /**
   * @description
   * The store of what the editor shows over itself
   */
  readonly dialog: typeof useDialogStore;

  /**
   * @description
   * The store of the help
   */
  readonly help: typeof useHelpStore;

  /**
   * @description
   * The store of the text that is typed right on the canvas
   */
  readonly typing: typeof useTypingStore;

  /**
   * @description
   * The store of what the editor knows of the user's game
   */
  readonly game: typeof useGameStore;
}
