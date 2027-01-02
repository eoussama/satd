import type { TNullable } from "@eoussama/core";
import type { TFont } from "@satd/model";

import type { TMenuGroup } from "../enums/menu-group.enum.ts";
import type { IMenuItem, IMenuListing, IMenuPage, IMenuSection, TMenuControl } from "../types/menu.type.ts";
import type { ISearch } from "./match.helper.ts";
import type { IScoredItem } from "./search.helper.ts";

import { isDefined } from "@eoussama/core";
import { formatWhole, t } from "@satd/language";
import { isPreviewFont, isSpriteFont } from "@satd/model";

import { useAppStore } from "../../state/app.state.ts";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useIssuesStore } from "../../state/issues.state.ts";
import { useMenuStore } from "../../state/menu.state.ts";
import { useModelStore } from "../../state/model.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { usePictureStore } from "../../state/picture.state.ts";
import { usePlayStore } from "../../state/play.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useTabsStore } from "../../state/tabs.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { useWordsStore } from "../../state/words.state.ts";
import { MENU_FILLERS, MENU_GROUP_LIMITS, MENU_GROUP_TITLES, MENU_GROUP_WEIGHTS, MENU_OPEN_SHOWN, MENU_RECENT_SHOWN } from "../consts/menu.const.ts";
import { PIECE_KINDS } from "../consts/piece.const.ts";
import { SETTINGS_SECTIONS } from "../consts/settings-section.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EProperty } from "../enums/property.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { showLayersTab } from "../panel/half.helper.ts";
import { isOnlyShown } from "../project/shown.helper.ts";
import { getShared, isMixed } from "../properties/mixed.helper.ts";
import { explainStart } from "../start/shown.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { listCommandItems, listShortcutItems } from "./command.helper.ts";
import { readTypedValue, toChoiceItems, toControlItem, toPickedItem } from "./control.helper.ts";
import { listCopyItems } from "./copy.helper.ts";
import { listGroupItems, listIssueItems, listTextDrawItems } from "./document.helper.ts";
import { AREA_CONTROL, PAWN_CONTROLS, PICTURE_CONTROLS, REACH_CONTROL, toResetOptionsItem } from "./export.helper.ts";
import { listCustomItems, listGameItems, listStorageItems } from "./game.helper.ts";
import { listSettingControls } from "./given.helper.ts";
import { GUIDE_CONTROLS, listGuideItems } from "./guide.helper.ts";
import { listHelpItems } from "./help.helper.ts";
import { listModelItems, listSpriteItems, remember } from "./library.helper.ts";
import { scoreNames, toSearch } from "./match.helper.ts";
import { listPaletteItems } from "./palette.helper.ts";
import { PLAY_CONTROLS, toSelectItem } from "./play.helper.ts";
import { listChangeItems, listPrefabItems, PREFAB_IMPORT_ITEM } from "./prefab.helper.ts";
import { listOpenItems, listProjectActions, listProjectItems, listSettingsActions, toProjectNameControl } from "./project.helper.ts";
import { listPropertyControls } from "./property.helper.ts";
import { describeNothing, filterSections, findItems, findNearest, groupBy, scoreItems, sortItems } from "./search.helper.ts";
import { CANVAS_CONTROLS, EDITOR_CONTROLS, HUD_CONTROLS, PANEL_CONTROLS, SHARE_CONTROL, VIEW_CONTROLS } from "./setting.helper.ts";
import { readSelected } from "./trial.helper.ts";
import { isWrittenColor } from "./value.helper.ts";
import { LOOK_CONTROLS, toPictureItem } from "./view.helper.ts";



/**
 * @description
 * How well something answers that is set to what is typed after its name, with none of the name typed and with all of it.
 * It comes before what only has the same words in it, and after what is called just what was typed.
 */
const TYPED_SCORES = { least: 90, whole: 45 } as const;

/**
 * @description
 * The same for one of a few values where only a part of the name is typed, such as vehicle for a vehicle color: what follows
 * is as likely the rest of the name, and whatever is called so comes first
 */
const TYPED_PART_SCORES = { least: 60, whole: 45 } as const;

/**
 * @description
 * The same for a text, which any words can be: whatever else answers to all that is typed comes first
 */
const TYPED_TEXT_SCORES = { least: 40, whole: 45 } as const;

/**
 * @description
 * How many rows of values are listed for what is typed
 */
const TYPED_SHOWN = 6;

/**
 * @description
 * How many words the name of something that is set can take up in what is typed
 */
const NAME_WORDS = 5;

/**
 * @description
 * What is set the most of each kind of TextDraw, which is offered while one is selected and nothing is typed
 */
const SUGGESTED: Readonly<Record<string, ReadonlyArray<string>>> = {
  [ETextDrawKind.TEXT]: [EProperty.TEXT, EProperty.FONT, EProperty.COLOR, EProperty.LETTER_SIZE, EProperty.POSITION].map(property => `property:${property}`),
  [ETextDrawKind.BOX]: [EProperty.BOX_COLOR, EProperty.TEXT_SIZE, EProperty.LETTER_SIZE, EProperty.POSITION].map(property => `property:${property}`),
  [ETextDrawKind.SPRITE]: ["property:texture", ...[EProperty.COLOR, EProperty.TEXT_SIZE, EProperty.POSITION].map(property => `property:${property}`)],
  [ETextDrawKind.PREVIEW]: ["property:model", "property:ready-view", "property:rotation", ...[EProperty.TEXT_SIZE, EProperty.POSITION].map(property => `property:${property}`)],
  several: [ECommand.ALIGN_LEFT, ECommand.ALIGN_CENTER, ECommand.ALIGN_TOP, ECommand.DISTRIBUTE_VERTICALLY].map(command => `command:${command}`),
  nothing: [ECommand.NEW_TEXTDRAW, ECommand.NEW_BOX, ECommand.NEW_SPRITE].map((command): string => `command:${command}`).concat("view:screen", "view:background"),
};

/**
 * @description
 * What everything the editor does and sets is read from
 */
const STORES = [
  useAppStore,
  useCustomStore,
  useDocumentStore,
  useExportStore,
  useGameStore,
  useIssuesStore,
  useMenuStore,
  useModelStore,
  usePaletteStore,
  usePictureStore,
  usePlayStore,
  usePrefabStore,
  useProjectStore,
  useScriptStore,
  useSettingsStore,
  useTabsStore,
  useViewStore,
] as const;

/**
 * @description
 * Read what everything the editor does and sets is read from. Any of it changing has everything read again.
 * Of the pointer on the canvas it is the tool alone that is taken up, and of the guides the one that is selected:
 * the rest of both changes with every move, and decides nothing.
 *
 * @returns The state of each store
 */
function readStores(): ReadonlyArray<unknown> {
  return [...STORES.map(store => store.getState()), useToolStore.getState().tool, useGuideStore.getState().selected, useWordsStore.getState().goTo !== null];
}

/**
 * @description
 * Listen for a change of anything the menu lists. A value that only shows on the canvas while it is gone through is none.
 *
 * @param listener - Called after each change
 * @returns Stops the listening
 */
export function subscribeToMenu(listener: () => void): () => void {
  const unsubscribes = STORES.map(store => store.subscribe(() => !isOnlyShown() && listener()));

  // The menu can be open before the words that were selected are known. They are forgotten as it closes, and it keeps its rows as it fades.
  unsubscribes.push(useWordsStore.subscribe(({ goTo }, before) => goTo !== null && before.goTo === null && listener()));

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}

/**
 * @description
 * Have what sets something of the project wait for one while the start page shows: what is under that is no project yet, and one that is changed is kept as one
 *
 * @param control - The control
 * @returns The control, which says so then
 */
function toWaiting(control: TMenuControl): TMenuControl {
  return { ...control, problem: () => explainStart() ?? control.problem?.() ?? null };
}

/**
 * @description
 * List everything the menu sets: the settings of prefabs, the properties of what is selected, how the document is looked at, the settings, and how the project is exported
 */
const listControls: () => ReadonlyArray<TMenuControl> = remember(readStores, () => [
  ...listSettingControls(),
  ...listPropertyControls(),
  ...LOOK_CONTROLS.map(toWaiting),
  ...PLAY_CONTROLS,
  ...Object.values(VIEW_CONTROLS),
  ...GUIDE_CONTROLS.map(toWaiting),
  ...Object.values(CANVAS_CONTROLS).flat(),
  ...Object.values(EDITOR_CONTROLS).flat(),
  ...Object.values(HUD_CONTROLS).flat(),
  ...Object.values(PANEL_CONTROLS),
  SHARE_CONTROL,
  ...[...Object.values(PAWN_CONTROLS), ...Object.values(PICTURE_CONTROLS), REACH_CONTROL, AREA_CONTROL].map(toWaiting),
  toProjectNameControl(),
]);

/**
 * @description
 * The two lists of the layers in the side panel, each to go to
 */
const TAB_ITEMS: ReadonlyArray<IMenuItem> = [
  { id: "tab:layers", group: EMenuGroup.VIEW, title: t("commandMenu.showTheLayers"), place: t("common.sidePanel"), words: t("commandMenu.listTabGoTo"), run: () => showLayersTab(ELayersTab.LAYERS) },
  { id: "tab:issues", group: EMenuGroup.VIEW, title: t("common.showTheIssues"), place: t("common.sidePanel"), words: t("commandMenu.problemsErrorsWarningsTabGoTo"), run: () => showLayersTab(ELayersTab.ISSUES) },
];

/**
 * @description
 * List the sections of the settings, each to open the settings on
 *
 * @returns The items
 */
function listSectionItems(): ReadonlyArray<IMenuItem> {
  return SETTINGS_SECTIONS.map(([section, title, hint]): IMenuItem => ({
    id: `section:${section}`,
    group: EMenuGroup.SETTINGS,
    title,
    place: t("common.settings"),
    words: `${t("commandMenu.titleSettings", { title })}, ${hint.replaceAll(",", " ")}`,
    run: () => useDialogStore.getState().openSettings(section),
    said: () => t("commandMenu.openedTheSettingsOnTitle", { title }),
  }));
}

/**
 * @description
 * Put items under headings, by where in the editor they belong
 *
 * @param items - The items
 * @returns The sections, in the order the places are first met in
 */
function sectionByPlace(items: ReadonlyArray<IMenuItem>): ReadonlyArray<IMenuSection> {
  const places = groupBy(items, item => item.place ?? "");

  return Array.from(places, ([place, rows]) => ({ title: place === "" ? null : place, rows }));
}

/**
 * @description
 * Leave out what is only listed when it is searched for: a part of something else, and what cannot be done now
 *
 * @param items - The items
 * @returns The ones that are listed
 */
function omitRare(items: ReadonlyArray<IMenuItem>): ReadonlyArray<IMenuItem> {
  return items.filter(item => item.rare !== true && (item.problem ?? null) === null);
}

/**
 * @description
 * List the controls of some group as rows
 *
 * @param groups - The groups
 * @returns The items
 */
function listControlItems(...groups: ReadonlyArray<TMenuGroup>): ReadonlyArray<IMenuItem> {
  return listControls().filter(control => groups.includes(control.group)).map(toControlItem);
}

/**
 * @description
 * A list to look through: a level with everything of one kind
 */
interface IMenuList extends Pick<IMenuPage, "id" | "placeholder" | "title">, Pick<IMenuItem, "words"> {

  /**
   * @description
   * The group the list has all of
   */
  readonly group: TMenuGroup;

  /**
   * @description
   * List what it has, under its headings
   *
   * @returns The sections
   */
  readonly read: () => ReadonlyArray<IMenuSection>;

  /**
   * @description
   * Count what it has, or null where a count says nothing
   *
   * @returns How many there are
   */
  readonly count?: () => number;

  /**
   * @description
   * What to say while it has nothing
   */
  readonly empty?: string;

  /**
   * @description
   * Whether it is only offered while it has something: a list of what many have no use for
   */
  readonly isRare?: boolean;
}

/**
 * @description
 * Make what reads the sections of a list that has no headings
 *
 * @param read - Reads the items
 * @returns What reads the sections
 */
function whole(read: () => ReadonlyArray<IMenuItem>): () => ReadonlyArray<IMenuSection> {
  return () => [{ title: null, rows: read() }];
}

/**
 * @description
 * The lists everything in the menu is found in
 */
const LISTS: ReadonlyArray<IMenuList> = [
  { id: "list:commands", group: EMenuGroup.COMMANDS, title: t("common.commands"), words: t("commandMenu.allCommandsActionsEverything"), placeholder: t("commandMenu.searchTheCommands"), read: () => sectionByPlace([...listCommandItems(), toControlItem(toProjectNameControl()), ...listProjectActions()]) },
  { id: "list:properties", group: EMenuGroup.PROPERTIES, title: t("common.properties"), words: t("commandMenu.root.selectionInspector"), placeholder: t("commandMenu.searchTheProperties"), read: whole(() => omitRare(listControlItems(EMenuGroup.PROPERTIES))), empty: t("commandMenu.nothingIsSelectedThePropertiesAreThose") },
  { id: "list:textdraws", group: EMenuGroup.TEXTDRAWS, title: t("common.textdrawsTitle"), words: t("commandMenu.goToFindSelectLayers"), placeholder: t("commandMenu.searchByNameOrText"), read: whole(listTextDrawItems), count: () => listTextDrawItems().length, empty: t("commandMenu.theDocumentHasNoTextdrawYet") },
  { id: "list:groups", group: EMenuGroup.GROUPS, title: t("common.groups"), words: t("commandMenu.goToFindSelectLayersFolders"), placeholder: t("common.searchByName"), read: whole(listGroupItems), count: () => listGroupItems().length, empty: t("commandMenu.theDocumentHasNoGroupYet") },
  { id: "list:issues", group: EMenuGroup.ISSUES, title: t("common.issuesTitle"), words: t("commandMenu.problemsErrorsWarningsGoTo"), placeholder: t("commandMenu.searchTheIssues"), read: whole(listIssueItems), count: () => useIssuesStore.getState().issues.length, empty: t("commandMenu.noIssuesTheGameTakesTheDocument") },
  { id: "list:projects", group: EMenuGroup.PROJECTS, title: t("common.projectsTitle"), words: t("commandMenu.openRecentOpenProjectSwitchTabs"), placeholder: t("commandMenu.searchTheProjects"), read: whole(listProjectItems), count: () => listProjectItems().length, empty: t("common.noOtherProject") },
  { id: "list:prefabs", group: EMenuGroup.PREFABS, title: t("common.prefabsTitle"), words: t("commandMenu.componentsSymbolsAssetsLibraryAddAPrefab"), placeholder: t("commandMenu.searchThePrefabs"), read: whole(() => omitRare(listPrefabItems())), count: () => PIECE_KINDS.length + usePrefabStore.getState().prefabs.length },
  { id: "list:palettes", group: EMenuGroup.PALETTES, title: t("commandMenu.colorsOfThePalettes"), words: t("commandMenu.swatchesStylesVariablesNamedColorsTheme"), placeholder: t("common.searchByName"), read: () => sectionByPlace(listPaletteItems()), count: () => listPaletteItems().length, isRare: true },
  { id: "list:models", group: EMenuGroup.MODELS, title: t("common.models"), words: t("commandMenu.vehiclesCarsSkinsWeaponsObjectsAddA"), placeholder: t("common.searchByNameOrNumber"), read: whole(listModelItems), count: () => listModelItems().length },
  { id: "list:sprites", group: EMenuGroup.SPRITES, title: t("commandMenu.root.sprites"), words: t("commandMenu.texturesImagesIconsAddASprite"), placeholder: t("common.searchLibrariesAndTextures"), read: whole(listSpriteItems), count: () => listSpriteItems().length },
  { id: "list:view", group: EMenuGroup.VIEW, title: t("common.view"), words: t("commandMenu.screenZoomBackgroundPanels"), placeholder: t("commandMenu.searchTheOptionsOfTheView"), read: () => sectionByPlace(omitRare([...listControlItems(EMenuGroup.VIEW), ...listGuideItems(), toPictureItem(), toSelectItem(), ...TAB_ITEMS])) },
  { id: "list:settings", group: EMenuGroup.SETTINGS, title: t("commandMenu.root.allSettings"), words: t("common.preferencesOptionsConfiguration"), placeholder: t("commandMenu.searchTheSettings"), read: () => sectionByPlace([...listControlItems(EMenuGroup.SETTINGS), ...listSectionItems(), ...listSettingsActions()]) },
  { id: "list:shortcuts", group: EMenuGroup.SHORTCUTS, title: t("commandMenu.changeAShortcut"), words: t("commandMenu.shortcutsKeysHotkeysBindingsKeyboard"), placeholder: t("commandMenu.searchByCommand"), read: () => sectionByPlace(listShortcutItems()) },
  { id: "list:export", group: EMenuGroup.EXPORT, title: t("common.exportOptions"), words: t("commandMenu.pawnCodeOptionsPictureOptions"), placeholder: t("commandMenu.searchTheOptions"), read: () => sectionByPlace(omitRare([...listControlItems(EMenuGroup.EXPORT), toResetOptionsItem()])) },
  { id: "list:game", group: EMenuGroup.GAME, title: t("common.gameFilesAndStorage"), words: t("commandMenu.gtaFolderDiskCustomModels"), placeholder: t("commandMenu.search"), read: () => sectionByPlace(omitRare([...listGameItems(), ...listStorageItems(), ...listCustomItems()])) },
  { id: "list:help", group: EMenuGroup.HELP, title: t("common.help"), words: t("commandMenu.aboutLinksSupportDocumentationDocs"), placeholder: t("commandMenu.search"), read: whole(() => omitRare(listHelpItems())) },
];

/**
 * @description
 * Make the level of a list
 *
 * @param list - The list
 * @param start - What stands in its field as it opens
 * @returns The level
 */
function toListPage(list: IMenuList, start?: string): IMenuPage {
  const { id, title, placeholder, empty } = list;
  const read = remember(readStores, list.read);

  return {
    id,
    title,
    placeholder,
    start,
    list: (text) => {
      const sections = read();

      return sections.every(section => section.rows.length === 0) ? { sections: [], note: empty ?? null } : filterSections(sections, text);
    },
  };
}

/**
 * @description
 * Make the row that opens a list
 *
 * @param list - The list
 * @returns The item
 */
function toListItem(list: IMenuList): IMenuItem {
  const { id, title, words } = list;

  return { id, title, group: EMenuGroup.LISTS, words, value: list.count === undefined ? undefined : formatWhole(list.count()), open: () => toListPage(list) };
}

/**
 * @description
 * Make the rows of the lists there are to look through
 *
 * @returns The items
 */
function listListItems(): ReadonlyArray<IMenuItem> {
  return LISTS.filter(({ count, isRare }) => isRare !== true || count?.() !== 0).map(list => toListItem(list));
}

/**
 * @description
 * List everything the editor does and sets, each once. It is a few hundred rows, and is read again when any of the stores changes.
 */
export const listOwnItems: () => ReadonlyArray<IMenuItem> = remember(readStores, () => [
  ...listCommandItems(),
  ...listProjectActions(),
  ...listControls().map(toControlItem),
  toPictureItem(),
  toSelectItem(),
  ...TAB_ITEMS,
  ...listSectionItems(),
  ...listSettingsActions(),
  PREFAB_IMPORT_ITEM,
  ...listCopyItems(),
  toResetOptionsItem(),
  ...listGameItems(),
  ...listStorageItems(),
  ...listCustomItems(),
  ...listHelpItems(),
  ...listListItems(),
  ...listControls().flatMap(toChoiceItems),
  ...listShortcutItems(),
]);

/**
 * @description
 * What a document, a browser or a game has any number of: the TextDraws, the guides, the issues, the projects, the colors of the palettes, the models and the textures
 */
const LIBRARIES: ReadonlyArray<() => ReadonlyArray<IMenuItem>> = [listTextDrawItems, listGroupItems, listGuideItems, listIssueItems, listProjectItems, listPrefabItems, listChangeItems, listPaletteItems, listModelItems, listSpriteItems];

/**
 * @description
 * Read what of the menu is searched, ahead of the first letter that is typed
 *
 * @returns Every item there is, a list for each thing they are read from
 */
export function readEverything(): ReadonlyArray<ReadonlyArray<IMenuItem>> {
  return [listOwnItems(), ...LIBRARIES.map(read => read())];
}

/**
 * @description
 * Read what is typed as a value that can be of nothing else than of a few things: a size of a screen such as 1366x768,
 * a percentage, or a color such as #FF0000
 *
 * @param text - What is typed
 * @returns The rows that set it, those that can be set now first, or none when it is no such value
 */
function readBare(text: string): ReadonlyArray<IMenuItem> {
  const trimmed = text.trim();
  const isSize = /^\d{3,4}\s*[x×*]\s*\d{3,4}$/i.test(trimmed);
  const isPercent = /^\d+(?:[.,]\d+)?\s*%$/.test(trimmed);
  const isColor = isWrittenColor(trimmed);
  const items = listControls()
    .filter(control => (isSize && control.id === "view:screen") || (isPercent && control.id === "view:zoom") || (isColor && control.kind === EMenuControl.COLOR))
    // With no name typed, two things of one name are told apart by where they are.
    .flatMap(control => readTypedValue(control, trimmed).map(item => ({ ...item, place: control.place })));

  return items.toSorted((first, second) => Number((first.problem ?? null) !== null) - Number((second.problem ?? null) !== null));
}

/**
 * @description
 * Read what is typed as the name of something that is set and what it is to be set to, such as "x 320" or "font pricedown"
 *
 * @param text - What is typed
 * @returns The rows that set it, each with how well it answers
 */
function readTyped(text: string): Array<IScoredItem> {
  const trimmed = text.trim();
  const words = trimmed.split(/\s+/);
  const found: Array<IScoredItem> = [];

  // "Rename the project" is no other name than "Rename project". What ends the name is never left out: it may be the first word of a text.
  for (const control of listControls()) {
    const weight = MENU_GROUP_WEIGHTS[control.group] + (control.weight ?? 0);

    for (let count = Math.min(words.length - 1, NAME_WORDS); count > 0; count--) {
      const share = scoreNames([control.title, ...control.words?.split(/\s*,\s*/) ?? []], toSearch(words.slice(0, count).filter((word, index) => index === count - 1 || !MENU_FILLERS.has(word.toLowerCase())).join(" ")));
      // What is typed after the name is kept as it is typed, for a text to have its spaces and its capitals.
      const rest = share === 0 ? "" : trimmed.replace(new RegExp(`^(?:\\S+\\s+){${count}}`), "");
      const items = rest === "" ? [] : readTypedValue(control, rest);

      if (items.length > 0) {
        // No name goes on with a number or a sign, so that after the whole name of a text one is what the text is to say.
        const isOther = control.kind === EMenuControl.TEXT && (share < 1 || /^\p{L}/u.test(rest));
        const isPart = control.kind === EMenuControl.CHOICE && share < 1;
        const scores = isOther ? TYPED_TEXT_SCORES : isPart ? TYPED_PART_SCORES : TYPED_SCORES;

        found.push(...items.map((item, index) => ({ item, score: scores.least + scores.whole * share + weight - index })));

        break;
      }
    }
  }

  // Something that cannot be set now comes after everything that can.
  return sortItems(found.map(({ item, score }) => ({ item, score: (item.problem ?? null) === null ? score : score - TYPED_SCORES.whole }))).slice(0, TYPED_SHOWN);
}

/**
 * @description
 * Find what answers to a search among everything there is
 *
 * @param search - What is searched for
 * @returns What does, each with how well
 */
function findEverywhere(search: ISearch): Array<IScoredItem> {
  const libraries = LIBRARIES.map(read => read());
  const own = findItems(listOwnItems(), search);
  const known = libraries.flatMap(items => scoreItems(items, search, false));
  const held = own.length + known.length > 0 ? known : libraries.flatMap(items => scoreItems(items, search, true));

  return [...own, ...held].map(({ item, score }) => ({ item, score: score + MENU_GROUP_WEIGHTS[item.group] }));
}

/**
 * @description
 * Leave out of what was found, of two things that do the same, the one that answers less well, and what was found twice
 *
 * @param found - What was found, the best first
 * @returns The ones that stay
 */
function omitTwins(found: ReadonlyArray<IScoredItem>): ReadonlyArray<IScoredItem> {
  const seen = new Set<string>();

  return found.filter(({ item }) => {
    const keys = [item.id, ...item.twin === undefined ? [] : [item.twin]];
    const isSeen = keys.some(key => seen.has(key));

    keys.forEach(key => seen.add(key));

    return !isSeen;
  });
}

/**
 * @description
 * What is changed of what is selected with a model or a texture that is found by its name, while everything selected can have one:
 * which TextDraws those are, the property that is set, and what it is called over the rows
 */
const CHANGES: Readonly<Partial<Record<TMenuGroup, { readonly isOf: (font: TFont) => boolean; readonly control: string; readonly title: string }>>> = {
  [EMenuGroup.MODELS]: { isOf: isPreviewFont, control: "property:model", title: t("commandMenu.changeTheModel") },
  [EMenuGroup.SPRITES]: { isOf: isSpriteFont, control: "property:texture", title: t("commandMenu.changeTheSprite") },
};

/**
 * @description
 * Offer the models or the textures that were found for what is selected, over the ones that add a TextDraw: whoever types the name of a car
 * with a model preview selected, and nothing else, has that one in mind.
 *
 * @param group - The group they were found in
 * @param items - What was found, the best first, each with what tells it from the others after the colon of its id
 * @param limit - How many are listed
 * @param text - What is typed
 * @param listed - The ids of what is listed by its whole name already, as after the name of the property
 * @returns The section, or nothing when something is selected that has none, or nothing is
 */
function listChanges(group: TMenuGroup, items: ReadonlyArray<IMenuItem>, limit: number, text: string, listed: ReadonlySet<string>): ReadonlyArray<IMenuSection> {
  const change = CHANGES[group];
  const textdraws = readSelected();
  const [first] = textdraws;
  const control = change === undefined || first === undefined || !textdraws.every(textdraw => change.isOf(textdraw.font)) ? undefined : listControls().find(({ id }) => id === change.control);

  if (change === undefined || first === undefined || control?.kind !== EMenuControl.CHOICE) {
    return [];
  }

  const isCut = items.length > limit + 1;
  const rows = items.slice(0, isCut ? limit : items.length)
    .map(item => toPickedItem(control, item.id.slice(item.id.indexOf(":") + 1)))
    .filter(item => item !== null)
    .filter(item => !listed.has(item.id));
  const page = toControlItem(control).open;
  const more: ReadonlyArray<IMenuItem> = !isCut || page === undefined
    ? []
    : [{ id: `more:${control.id}`, title: t("commandMenu.showAllCount", { count: formatWhole(items.length) }), group: control.group, noted: control.id, open: () => ({ ...page(), start: text }) }];

  return rows.length === 0 ? [] : [{ title: t("commandMenu.titleOfSubject", { title: change.title, subject: textdraws.length === 1 ? first.name : t("common.textdraws", { count: textdraws.length }) }), rows: [...rows, ...more] }];
}

/**
 * @description
 * List what answers to what is typed under the names of its groups, the group with the best answer first and the best first in each.
 * A group with more than a few has them all one level down. A model or a texture that is found is offered for what is selected first,
 * while that is of nothing but model previews or sprites, before the TextDraws that show it already, and then as one to add.
 *
 * @param text - What is typed
 * @returns What to list
 */
function listFound(text: string): IMenuListing {
  const bare = readBare(text);

  if (bare.length > 0) {
    return { sections: [{ title: null, rows: bare }], note: null };
  }

  const search = toSearch(text);
  const found = omitTwins(sortItems([...readTyped(text), ...findEverywhere(search)]));

  if (found.length === 0) {
    const nearest = findNearest(omitRare(listOwnItems()), search);

    return {
      sections: [nearest.length === 0 ? { title: MENU_GROUP_TITLES[EMenuGroup.LISTS], rows: listListItems() } : { title: null, rows: nearest }],
      note: describeNothing(text, nearest.length > 0),
      isNear: true,
    };
  }

  const groups = groupBy(found.map(({ item }) => item), item => item.group);
  const listed = new Set(found.map(({ item }) => item.id));
  const readRoom = (items: ReadonlyArray<IMenuItem>): number => items[0] === found[0]?.item ? MENU_GROUP_LIMITS.first : MENU_GROUP_LIMITS.other;
  const changes = Array.from(groups, ([group, items]) => ({ group, sections: listChanges(group, items, readRoom(items), text, listed) })).find(({ sections }) => sections.length > 0);
  const [textdraw] = groups.get(EMenuGroup.TEXTDRAWS) ?? [];
  // One that shows the very model, and is called something else, is not the one that is looked for by whoever has another selected to give it to.
  const isOnlyShowing = textdraw !== undefined && scoreNames([textdraw.title], search) === 0;
  const lead = Array.from(groups.keys()).find(group => group === changes?.group || (isOnlyShowing && group === EMenuGroup.TEXTDRAWS));

  return {
    note: null,
    sections: Array.from(groups).flatMap(([group, items]) => {
      const list = LISTS.find(candidate => candidate.group === group);
      const limit = changes?.group === group ? MENU_GROUP_LIMITS.other : readRoom(items);
      const isCut = items.length > limit + 1 && list !== undefined;
      const more: IMenuItem | null = isCut
        ? { id: `more:${group}`, title: t("commandMenu.showAllCount", { count: formatWhole(items.length) }), group, noted: list.id, open: () => toListPage(list, text) }
        : null;

      return [...group === lead ? changes?.sections ?? [] : [], { title: MENU_GROUP_TITLES[group], rows: more === null ? items : [...items.slice(0, limit), more] }];
    }),
  };
}

/**
 * @description
 * Tell what is offered while nothing is typed: what is set the most of what is selected, or what one starts with
 *
 * @returns What it is called, and the ids of the items
 */
function readSuggested(): readonly [title: string, ids: ReadonlyArray<string>] {
  const textdraws = readSelected();
  const [first] = textdraws;

  if (first === undefined) {
    return [t("commandMenu.toStartWith"), SUGGESTED.nothing ?? []];
  }

  const kind = getShared(textdraws, getTextDrawKind);
  const properties = isMixed(kind) ? [EProperty.POSITION, EProperty.COLOR, EProperty.TEXT_SIZE].map(property => `property:${property}`) : SUGGESTED[kind] ?? [];

  return textdraws.length === 1 ? [first.name, properties] : [t("common.textdraws", { count: textdraws.length }), [...SUGGESTED.several ?? [], ...properties.slice(0, 3)]];
}

/**
 * @description
 * List what the menu offers before anything is typed: the other projects that are open, what was used last, what fits what is selected,
 * and the lists to look through
 *
 * @returns What to list
 */
function listOffered(): IMenuListing {
  const known = new Map(listOwnItems().map(item => [item.id, item]));
  const find = (id: string): IMenuItem | undefined => known.get(id) ?? [listPaletteItems, listModelItems, listSpriteItems].map(read => read().find(item => item.id === id)).find(isDefined);
  const isDoable = (item: IMenuItem | undefined): item is IMenuItem => item !== undefined && (item.problem ?? null) === null;
  const used = useMenuStore.getState().used.map(find).filter(isDoable).slice(0, MENU_RECENT_SHOWN);
  // What was used last is on top, and is not listed twice.
  const isLeft = (id: string): boolean => used.every(item => item.id !== id);
  const [title, ids] = readSuggested();
  const suggested = ids.filter(isLeft).map(id => known.get(id)).filter(isDoable);

  return {
    note: null,
    sections: [
      { title: t("common.openProjects"), rows: listOpenItems().slice(0, MENU_OPEN_SHOWN) },
      { title: MENU_GROUP_TITLES[EMenuGroup.RECENT], rows: used },
      { title, rows: suggested },
      { title: MENU_GROUP_TITLES[EMenuGroup.LISTS], rows: listListItems().filter(item => isLeft(item.id)) },
    ].filter(section => section.rows.length > 0),
  };
}

/**
 * @description
 * The first level of the command menu, which everything the editor does, sets and has is found from
 */
export const ROOT_PAGE: IMenuPage = {
  id: "root",
  title: t("common.commandMenu"),
  placeholder: t("commandMenu.searchOrTypeACommandASetting"),
  list: text => text.trim() === "" ? listOffered() : listFound(text),
};

/**
 * @description
 * Find the level something of the editor's own opens, for the menu to be opened on it
 *
 * @param id - The id of what opens it
 * @returns The level, or null when nothing of the kind opens one
 */
export function findLevel(id: string): TNullable<IMenuPage> {
  return listOwnItems().find(item => item.id === id)?.open?.() ?? null;
}
