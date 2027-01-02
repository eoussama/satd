import type { IPart } from "../types/part.type.ts";

import { loadHelp } from "@satd/language";
import { createPart } from "../app/part.helper.ts";



/*
 * The parts of the editor that are not loaded with the rest: what shows only once something is opened, with all that only it needs.
 * A file that is loaded with the editor imports nothing of them but types.
 */

/**
 * @description
 * What keeps the text of the document and the document one
 */
export const ENGINE_PART = createPart(async () => import("../sheet/sync.helper.ts"));

/**
 * @description
 * The field of the text of the document, with the editor of code it is made with. It shows nothing without what keeps the text,
 * so one is not there without the other.
 */
export const TEXT_PART = createPart(async () => {
  const [error] = await ENGINE_PART.load();

  if (error !== null) {
    throw error;
  }

  return import("../../components/sheet/sheet-field/SheetField.tsx");
});

/**
 * @description
 * The field of the exported code, on the same editor of code
 */
export const SCRIPT_PART = createPart(async () => import("../../components/export/script-field/ScriptField.tsx"));

/**
 * @description
 * The field Pawn code is pasted or typed in to be imported, on the same editor of code
 */
export const CODE_PART = createPart(async () => import("../../components/generic/code-field/CodeField.tsx"));

/**
 * @description
 * The catalog of the models people have a name for, which the model store is handed as it arrives
 */
export const CATALOG_PART = createPart(async () => {
  const catalog = await import("../model/catalog.helper.ts");

  catalog.shareCatalog();

  return catalog;
});

/**
 * @description
 * What paints the game view, with the renderer it paints on the graphics card with
 */
export const GAME_VIEW_PART = createPart(async () => import("../stage/game-painter.helper.ts"));

/**
 * @description
 * What measures how far what is selected is from what is pointed at while Alt is held, and draws it
 */
export const DISTANCES_PART = createPart(async () => {
  const [tracker, painter] = await Promise.all([import("../stage/distance.helper.ts"), import("../stage/distance-painter.helper.ts")]);

  return { ...tracker, ...painter };
});

/**
 * @description
 * What a text is typed with right on the canvas, what draws its caret, what is selected in it and its codes, and the row of dots that colors what is selected
 */
export const TYPING_PART = createPart(async () => {
  const [session, painter, dots] = await Promise.all([import("../typing/session.helper.ts"), import("../stage/typing-painter.helper.ts"), import("../../components/words/canvas-dots/CanvasDots.tsx")]);

  return { ...session, ...painter, ...dots };
});

/**
 * @description
 * What the color picker reads the screen with, and the magnifier that shows it
 */
export const SAMPLE_PART = createPart(async () => {
  const [component, lens] = await Promise.all([import("../../components/tools/color-lens/ColorLens.tsx"), import("../sample/lens.helper.ts")]);

  return { ...component, ...lens };
});

/**
 * @description
 * What repeats what is selected in a grid, and the popover its numbers are asked for in
 */
export const REPEAT_PART = createPart(async () => {
  const [component, session] = await Promise.all([import("../../components/tools/repeat-popover/RepeatPopover.tsx"), import("../repeat/session.helper.ts")]);

  return { ...component, ...session };
});

/**
 * @description
 * What the preview shows, which has the game's screen as a player sees it
 */
export const PLAY_PART = createPart(async () => import("../../components/play/play-view/PlayView.tsx"));

/**
 * @description
 * What paints what the game and SA-MP show over the screen, with the letters of the chat
 */
export const HUD_PART = createPart(async () => import("../hud/painter.helper.ts"));

/**
 * @description
 * What the sections of the settings show
 */
export const SETTINGS_PART = createPart(async () => import("../../components/settings/settings-section/SettingsSection.tsx"));

/**
 * @description
 * What the dialog that exports to Pawn shows
 */
export const PAWN_EXPORT_PART = createPart(async () => import("../../components/export/pawn-export/PawnExport.tsx"));

/**
 * @description
 * The options the code is written with
 */
export const PAWN_SETTINGS_PART = createPart(async () => import("../../components/export/pawn-settings/PawnSettings.tsx"));

/**
 * @description
 * What the dialog that imports Pawn code shows
 */
export const PAWN_IMPORT_PART = createPart(async () => import("../../components/import/pawn-import/PawnImport.tsx"));

/**
 * @description
 * What the dialog that exports a picture shows
 */
export const PICTURE_EXPORT_PART = createPart(async () => import("../../components/export/picture-export/PictureExport.tsx"));

/**
 * @description
 * Every model there is to pick from. How each is shown goes by the catalog, which is there first.
 */
export const MODELS_PART = createPart(async () => CATALOG_PART.load().then(async () => import("../../components/models/model-browser/ModelBrowser.tsx")));

/**
 * @description
 * What the dialog of the custom models shows
 */
export const CUSTOM_MODELS_PART = createPart(async () => import("../../components/models/custom-models/CustomModels.tsx"));

/**
 * @description
 * Every sprite there is to pick from
 */
export const SPRITES_PART = createPart(async () => import("../../components/sprites/sprite-shelves/SpriteShelves.tsx"));

/**
 * @description
 * The prefabs there are to put on the canvas, which the picker of their tool opens
 */
export const PREFABS_PART = createPart(async () => import("../../components/prefabs/prefab-browser/PrefabBrowser.tsx"));

/**
 * @description
 * What takes prefabs in that come from elsewhere, as from a file or a text that is pasted, and asks which is to be kept of two
 */
export const PREFAB_IMPORT_PART = createPart(async () => import("../prefab/import.helper.ts"));

/**
 * @description
 * The guide that tells an AI chat how to write a screen as text
 */
export const GUIDE_PART = createPart(async () => import("../sheet/guide.helper.ts"));

/**
 * @description
 * What writes the document as Pawn code
 */
export const WRITER_PART = createPart(async () => import("../export/live.helper.ts"));

/**
 * @description
 * What tells the names the includes of a script have already, which are more than a thousand
 */
export const NAMES_PART = createPart(async () => import("../export/include-name.helper.ts"));

/**
 * @description
 * What reads the TextDraws of Pawn code
 */
export const READER_PART = createPart(async () => import("../import/reading.helper.ts"));

/**
 * @description
 * What changes the palettes of the browser, says what became of them, and keeps them and the projects that are open one. Until it arrives nothing is changed here,
 * and what another window changed meanwhile is taken in as it does. Whatever changes a palette has the function from here, though it be of a part itself:
 * the watching begins as this arrives, and without it an undo would be of the project alone.
 */
export const PALETTES_PART = createPart(async () => {
  const [change, { describePalettes }, { watchPalettes }] = await Promise.all([import("../palette/change.helper.ts"), import("../palette/say.helper.ts"), import("../palette/watch.helper.ts")]);

  return { ...change, describePalettes, watchPalettes };
});

/**
 * @description
 * What a color is picked with beside its field: the area, the sliders, the colors of the palettes and those of the game.
 * It changes palettes, so what does that is there first.
 */
export const COLORS_PART = createPart(async () => {
  const [error] = await PALETTES_PART.load();

  if (error !== null) {
    throw error;
  }

  return import("../../components/generic/color-picker/ColorPicker.tsx");
});

/**
 * @description
 * The palettes among the properties, while nothing is selected, with what is done to them there. What changes them is there first.
 */
export const PALETTE_SECTION_PART = createPart(async () => {
  const [error] = await PALETTES_PART.load();

  if (error !== null) {
    throw error;
  }

  const [component, section] = await Promise.all([import("../../components/palettes/palette-section/PaletteSection.tsx"), import("../palette/section.helper.ts")]);

  return { ...component, ...section };
});

/**
 * @description
 * The settings of a prefab among the properties on its tab, while nothing is selected
 */
export const PREFAB_SETTINGS_PART = createPart(async () => import("../../components/prefabs/prefab-settings/PrefabSettings.tsx"));

/**
 * @description
 * What the command menu holds, with everything it lists, which is made ready to be searched as it arrives.
 * It finds the models by the names of the catalog and changes the colors of palettes, so both are there first.
 */
export const MENU_PART = createPart(async () => {
  const [[error]] = await Promise.all([PALETTES_PART.load(), CATALOG_PART.load()]);

  if (error !== null) {
    throw error;
  }

  const [panel, { prepareMenu }] = await Promise.all([import("../../components/command-menu/menu-panel/MenuPanel.tsx"), import("../command-menu/prepare.helper.ts")]);

  prepareMenu();

  return panel;
});

/**
 * @description
 * What the dialog shows that asks how the editor is to start
 */
export const SETUP_PART = createPart(async () => import("../../components/setup/setup-view/SetupView.tsx"));

/**
 * @description
 * The templates of the start page, with the dialog that shows one of them
 */
export const TEMPLATES_PART = createPart(async () => import("../../components/start/start-templates/StartTemplates.tsx"));

/**
 * @description
 * What the help shows and everything it says, in the language that is spoken
 */
export const HELP_PART = createPart(async () => {
  await loadHelp();

  return import("../../components/help/help-view/HelpView.tsx");
});

/**
 * @description
 * What the user saved for every project, on the start page. What is done with a palette there is loaded with it.
 */
export const SAVED_PART = createPart(async () => {
  const [error] = await PALETTES_PART.load();

  if (error !== null) {
    throw error;
  }

  return import("../../components/start/start-saved/StartSaved.tsx");
});

/**
 * @description
 * What shows around the editor, a card at a time
 */
export const TOUR_PART = createPart(async () => import("../../components/setup/tour-card/TourCard.tsx"));

/**
 * @description
 * What looks for issues with the document, and the list of them. What it finds shows from the start, so it is there before the editor shows, or a moment after.
 */
export const ISSUES_PART = createPart(async () => {
  const [component, validation] = await Promise.all([import("../../components/issues/issue-list/IssueList.tsx"), import("../issues/validation.helper.ts")]);

  return { ...component, ...validation };
});

/**
 * @description
 * What makes a screen a link, and opens one
 */
export const LINK_PART = createPart(async () => import("../link/pack.helper.ts"));

/**
 * @description
 * What opens the files somebody hands over, each for what it is: one that is picked, dropped on the window or opened with the editor from the system
 */
export const OPENING_PART = createPart(async () => import("../project/batch.helper.ts"));

/**
 * @description
 * What takes out of the browser what nothing uses anymore, a while after something was let go of. The settings let go of it at once, and say how much there is.
 */
export const CLEANING_PART = createPart(async () => import("../cleaning/sweep.helper.ts"));

/**
 * @description
 * What tells a screen reader what changes. The first change is told of too, so it is there before the editor shows.
 */
export const ANNOUNCE_PART = createPart(async () => import("../announce/watch.helper.ts"));

/**
 * @description
 * The properties of what is selected. Nothing is as the editor shows, and it is loaded with it all the same, for the first thing that is selected.
 */
export const SELECTION_PART = createPart(async () => import("../../components/properties/selection-properties/SelectionProperties.tsx"));

/**
 * @description
 * What reminds somebody that a tip can be left, once the editor was of use to them
 */
export const REMINDER_PART = createPart(async () => import("../support/remind.helper.ts"));

/**
 * @description
 * Every part of the editor that is loaded once it is asked for, in the order they are loaded ahead once the editor shows:
 * what is likely to be opened first comes first
 */
export const PARTS: ReadonlyArray<IPart<object>> = [
  ISSUES_PART,
  ANNOUNCE_PART,
  SELECTION_PART,
  OPENING_PART,
  LINK_PART,
  CATALOG_PART,
  PALETTES_PART,
  PALETTE_SECTION_PART,
  PREFAB_SETTINGS_PART,
  NAMES_PART,
  SETTINGS_PART,
  MENU_PART,
  WRITER_PART,
  ENGINE_PART,
  GUIDE_PART,
  GAME_VIEW_PART,
  TYPING_PART,
  COLORS_PART,
  DISTANCES_PART,
  SAMPLE_PART,
  REPEAT_PART,
  MODELS_PART,
  SPRITES_PART,
  PREFABS_PART,
  PREFAB_IMPORT_PART,
  PAWN_EXPORT_PART,
  PAWN_SETTINGS_PART,
  PLAY_PART,
  SCRIPT_PART,
  TEXT_PART,
  READER_PART,
  PAWN_IMPORT_PART,
  CODE_PART,
  PICTURE_EXPORT_PART,
  HUD_PART,
  CUSTOM_MODELS_PART,
  SETUP_PART,
  HELP_PART,
  SAVED_PART,
  TEMPLATES_PART,
  TOUR_PART,
  REMINDER_PART,
  CLEANING_PART,
];
