import type { TNullable } from "@eoussama/core";

import type { IChoice } from "../types/choice.type.ts";
import type { IPawnSettings, IPictureSettings } from "../types/export.type.ts";
import type { IMenuChoice, IMenuItem, IMenuOption, IMenuSwitch, IMenuText, TMenuControl } from "../types/menu.type.ts";

import { t } from "@satd/language";
import { EFloatStyle, EPawnTarget, EVariableShape, MAX_FIXED_DECIMALS } from "@satd/pawn";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { PICTURE_SCALE_MAX } from "../consts/export.const.ts";
import { ACCENT_CHOICES, COLOR_CHOICES, FLOAT_CHOICES, INDENT_CHOICES, LINE_ENDING_CHOICES, PALETTE_COLOR_CHOICES, SETTER_CHOICES, VARIABLE_CHOICES } from "../consts/pawn-options.const.ts";
import { AREA_CHOICES } from "../consts/shot.const.ts";
import { TARGET_CHOICES } from "../consts/target.const.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EReach } from "../enums/reach.enum.ts";
import { hasHome, isPainted } from "../export/options.helper.ts";
import { isSameOptions } from "../export/settings.helper.ts";
import { listVariableChoices, toInitialPawn, toUsedVariables } from "../export/variables.helper.ts";
import { isAnyHudShown } from "../hud/parts.helper.ts";
import { getShotScreen } from "../shot/shot.helper.ts";
import { formatScreen } from "../view/screen.helper.ts";
import { readNumbers } from "./value.helper.ts";



/**
 * @description
 * What an option of an export is called, what else people call it, and why it does nothing now, if it does nothing
 */
type TOptionInit = Pick<TMenuControl, "problem" | "title" | "words">;

/**
 * @description
 * Where the options of the code are, and those of the picture
 */
const PLACES = { pawn: t("commandMenu.exportToPawn"), picture: t("commandMenu.exportAsAPicture") } as const;

/**
 * @description
 * Why what goes by imported code does nothing where there is none
 */
const NOT_IMPORTED = t("commandMenu.noTextdrawWasImportedFromCode");

/**
 * @description
 * Read how the project is written as Pawn code
 *
 * @returns The options
 */
function readPawn(): IPawnSettings {
  return useExportStore.getState().settings.pawn;
}

/**
 * @description
 * Make what tells why an option does nothing now
 *
 * @param isOf - Tells whether the option does something with the others as they are
 * @param reason - What it takes
 * @returns What tells it
 */
function unless(isOf: (settings: IPawnSettings) => boolean, reason: string): () => TNullable<string> {
  return () => isOf(readPawn()) ? null : reason;
}

/**
 * @description
 * Make the control of an option of the code that is on or off
 *
 * @param key - Which option
 * @param init - What it is called
 * @returns The control
 */
function toSwitch(key: { [K in keyof IPawnSettings]: IPawnSettings[K] extends boolean ? K : never }[keyof IPawnSettings], init: TOptionInit): IMenuSwitch {
  return {
    id: `export:pawn.${key}`,
    group: EMenuGroup.EXPORT,
    place: PLACES.pawn,
    ...init,
    kind: EMenuControl.SWITCH,
    read: () => readPawn()[key],
    write: isOn => useExportStore.getState().setPawn({ [key]: isOn }),
  };
}

/**
 * @description
 * Make the control of an option of the code that has one of a few values
 *
 * @param key - Which option
 * @param init - What it is called
 * @param choices - The values, as the options offer them
 * @returns The control
 */
function toChoice<K extends keyof IPawnSettings>(key: K, init: TOptionInit, choices: ReadonlyArray<IChoice<IPawnSettings[K]>>): IMenuChoice {
  // A value can be a tab, which tells nobody anything: a value goes by what it is called.
  const values = choices.map(({ value, label, hint }) => ({ id: label, label, hint, set: () => useExportStore.getState().setPawn({ [key]: value }) }));

  return {
    id: `export:pawn.${key}`,
    group: EMenuGroup.EXPORT,
    place: PLACES.pawn,
    ...init,
    kind: EMenuControl.CHOICE,
    options: () => values,
    read: () => choices.find(({ value }) => value === readPawn()[key])?.label ?? null,
  };
}

/**
 * @description
 * Make the control of an option of the code that is a name in it
 *
 * @param key - Which option
 * @param init - What it is called
 * @returns The control
 */
function toName(key: "functionName" | "globalArray" | "playerArray", init: TOptionInit): IMenuText {
  return {
    id: `export:pawn.${key}`,
    group: EMenuGroup.EXPORT,
    place: PLACES.pawn,
    ...init,
    kind: EMenuControl.TEXT,
    read: () => readPawn()[key],
    write: text => useExportStore.getState().setPawn({ [key]: text.trim() }),
  };
}

/**
 * @description
 * Tell why an option of imported code does nothing: no TextDraw of the document was imported
 *
 * @returns The reason, or null when one was
 */
function explainImported(): TNullable<string> {
  const { read } = useExportStore.getState().settings;

  return useDocumentStore.getState().history.present.state.textdraws.some(({ id }) => Object.hasOwn(read, id)) ? null : NOT_IMPORTED;
}

/**
 * @description
 * Check if a script has a name for one of the TextDraws of the document
 *
 * @returns True if one does, false otherwise
 */
function isScripted(): boolean {
  return hasHome(useDocumentStore.getState().history.present.state.textdraws, useExportStore.getState().settings);
}

/**
 * @description
 * What the variables can be, whether there is a script or not
 */
const VARIABLES = toChoice("variables", { title: t("commandMenu.export.variables"), words: t("commandMenu.arraysNamesAsInTheScriptScript") }, VARIABLE_CHOICES);

/**
 * @description
 * What the names of a script are called among the variables
 */
const SCRIPT_CHOICE = VARIABLE_CHOICES.find(({ value }) => value === EVariableShape.SCRIPT)?.label ?? "";

/**
 * @description
 * What sets how the project is written as Pawn code. Whoever adds an option is told by the type checker that it is to be set
 * from the command menu too. One that does nothing with the others as they are says what it takes, and is not listed in the options either.
 */
export const PAWN_CONTROLS: Readonly<Record<keyof IPawnSettings, TMenuControl>> = {
  target: toChoice("target", { title: t("commandMenu.export.server"), words: t("commandMenu.sampOpenMpTarget") }, TARGET_CHOICES),
  setters: toChoice("setters", { title: t("commandMenu.export.setters"), words: t("commandMenu.defaultsAllProperties") }, SETTER_CHOICES),
  variables: {
    ...VARIABLES,
    options: () => VARIABLES.options().filter(({ id }) => listVariableChoices(isScripted()).some(({ label }) => label === id)),
    read: () => VARIABLE_CHOICES.find(({ value }) => value === toUsedVariables(readPawn().variables, isScripted()))?.label ?? null,
    others: () => isScripted() ? [] : [{ id: "export:pawn.variables.script", group: EMenuGroup.EXPORT, title: SCRIPT_CHOICE, place: PLACES.pawn, problem: NOT_IMPORTED }],
  },
  globalArray: toName("globalArray", { title: t("commandMenu.export.globalArray"), problem: unless(({ variables }) => variables === EVariableShape.ARRAY, t("commandMenu.theVariablesAreNotArrays")) }),
  playerArray: toName("playerArray", { title: t("commandMenu.export.playerArray"), problem: unless(({ variables }) => variables === EVariableShape.ARRAY, t("commandMenu.theVariablesAreNotArrays")) }),
  functions: toSwitch("functions", { title: t("commandMenu.export.functions"), words: t("commandMenu.wrapCreateShowHide") }),
  functionName: toName("functionName", { title: t("commandMenu.export.functionName"), problem: unless(({ functions }) => functions, t("commandMenu.functionsAreOff")) }),
  floatStyle: toChoice("floatStyle", { title: t("commandMenu.export.numbers"), words: t("commandMenu.export.floatsDecimals") }, FLOAT_CHOICES),
  decimals: {
    id: "export:pawn.decimals",
    group: EMenuGroup.EXPORT,
    place: PLACES.pawn,
    title: t("commandMenu.export.decimals"),
    problem: unless(({ floatStyle }) => floatStyle === EFloatStyle.FIXED, t("commandMenu.theNumbersAreNotFixed")),
    kind: EMenuControl.NUMBERS,
    parts: [{ label: t("commandMenu.aNumber"), limits: { min: 1, max: MAX_FIXED_DECIMALS, integer: true } }],
    example: "3",
    offers: Array.from({ length: MAX_FIXED_DECIMALS }, (_, index) => ({ values: [index + 1] })),
    read: () => [readPawn().decimals],
    write: ([decimals = 1]) => useExportStore.getState().setPawn({ decimals }),
  },
  colorStyle: toChoice("colorStyle", { title: t("commandMenu.export.colors"), words: t("commandMenu.export.hexDecimal") }, COLOR_CHOICES),
  paletteColors: toChoice("paletteColors", { title: t("commandMenu.export.paletteColors"), words: t("commandMenu.defineConstantsNamesOfColorsNamedColors"), problem: () => useDocumentStore.getState().history.present.state.textdraws.some(isPainted) ? null : t("commandMenu.noTextdrawHasAColorOfA") }, PALETTE_COLOR_CHOICES),
  keepsArguments: toSwitch("keepsArguments", { title: t("commandMenu.export.computedValues"), problem: explainImported }),
  keepsSetters: toSwitch("keepsSetters", { title: t("commandMenu.export.importedSetters"), problem: explainImported }),
  declarations: toSwitch("declarations", { title: t("commandMenu.export.declarations"), words: t("commandMenu.export.newVariables") }),
  comments: toSwitch("comments", { title: t("commandMenu.export.comments"), words: t("commandMenu.groupNamesNamesOfGroups"), problem: () => useDocumentStore.getState().history.present.state.groups.length > 0 ? null : t("commandMenu.theProjectHasNoGroup") }),
  accents: toChoice("accents", { title: t("commandMenu.export.accentedLetters"), words: t("commandMenu.encodingEscapesSpecialCharacters") }, ACCENT_CHOICES),
  unknownDefaults: toSwitch("unknownDefaults", { title: t("commandMenu.export.unknownDefaults"), problem: unless(({ target }) => target === EPawnTarget.SAMP, t("commandMenu.onlyCodeForSaMpHasIt")) }),
  longNames: toSwitch("longNames", { title: t("commandMenu.export.longNames"), problem: unless(({ target }) => target === EPawnTarget.OPEN_MP, t("commandMenu.onlyCodeForOpenMpHasIt")) }),
  indent: toChoice("indent", { title: t("commandMenu.export.indent"), words: t("commandMenu.export.tabSpaces"), problem: unless(({ functions }) => functions, t("commandMenu.functionsAreOff")) }, INDENT_CHOICES),
  lineEnding: toChoice("lineEnding", { title: t("commandMenu.export.lineEndings"), words: t("commandMenu.crlfLfNewLine") }, LINE_ENDING_CHOICES),
};

/**
 * @description
 * What stands for the target screen among the sizes of a picture
 */
const TARGET = "target";

/**
 * @description
 * List the sizes a picture can have: that of the target screen, and each multiple of the canvas
 *
 * @returns The sizes, as values to pick
 */
function listSizes(): ReadonlyArray<IMenuOption> {
  const { screen } = useViewStore.getState();
  const { setPicture } = useExportStore.getState();

  return [
    { id: TARGET, label: formatScreen(screen), hint: t("commandMenu.export.targetScreen"), set: () => setPicture({ scale: null }) },
    ...Array.from({ length: PICTURE_SCALE_MAX }, (_, index) => ({
      id: String(index + 1),
      label: formatScreen(getShotScreen(index + 1, screen)),
      hint: t("commandMenu.scaleTimesTheCanvas", { scale: index + 1 }),
      set: () => setPicture({ scale: index + 1 }),
    })),
  ];
}

/**
 * @description
 * What sets how the project is painted as a picture. Whoever adds an option is told by the type checker that it is to be set from the command menu too.
 */
export const PICTURE_CONTROLS: Readonly<Record<keyof IPictureSettings, TMenuControl>> = {
  scale: {
    id: "export:picture.scale",
    group: EMenuGroup.EXPORT,
    place: PLACES.picture,
    title: t("commandMenu.export.size"),
    words: t("commandMenu.pictureSizeImageSizeScale"),
    // Whoever types size means that of what is selected, where something is.
    weight: -20,
    kind: EMenuControl.CHOICE,
    options: listSizes,
    // A size is typed as one, and as how many times larger than the canvas it is.
    take: (text) => {
      const [width] = readNumbers(text, 2) ?? [];

      return listSizes().find(size => size.id === text.trim() || (width !== undefined && size.label.startsWith(`${width} `))) ?? null;
    },
    read: () => String(useExportStore.getState().settings.picture.scale ?? TARGET),
  },
  background: {
    id: "export:picture.background",
    group: EMenuGroup.EXPORT,
    place: PLACES.picture,
    title: t("commandMenu.export.background"),
    words: t("commandMenu.export.transparentSeeThrough"),
    weight: -4,
    kind: EMenuControl.SWITCH,
    read: () => useExportStore.getState().settings.picture.background,
    write: background => useExportStore.getState().setPicture({ background }),
  },
  hud: {
    id: "export:picture.hud",
    group: EMenuGroup.EXPORT,
    place: PLACES.picture,
    title: "HUD",
    words: t("commandMenu.whatTheGameShowsMapChatHealth"),
    problem: () => isAnyHudShown(useSettingsStore.getState().settings.hud) ? null : t("commandMenu.nothingOfTheHudShowsOverThe"),
    kind: EMenuControl.SWITCH,
    read: () => useExportStore.getState().settings.picture.hud,
    write: hud => useExportStore.getState().setPicture({ hud }),
  },
};

/**
 * @description
 * Whether the code is of what is selected alone, in the panel beside the canvas and in the dialog
 */
export const REACH_CONTROL: TMenuControl = {
  id: "export:reach",
  group: EMenuGroup.EXPORT,
  place: PLACES.pawn,
  title: t("commandMenu.export.selectedOnly"),
  words: t("commandMenu.onlyTheSelectionSelectedTextdraws"),
  problem: () => useDocumentStore.getState().selection.length === 0 ? t("commandMenu.nothingIsSelected") : null,
  kind: EMenuControl.SWITCH,
  read: () => useScriptStore.getState().reach === EReach.SELECTED,
  write: isOn => useScriptStore.getState().setReach(isOn ? EReach.SELECTED : EReach.ALL),
};

/**
 * @description
 * What of the screen the picture is of: all of it, or what is selected
 */
export const AREA_CONTROL: TMenuControl = {
  id: "export:area",
  group: EMenuGroup.EXPORT,
  place: PLACES.picture,
  title: t("commandMenu.export.area"),
  words: t("commandMenu.cropOnlyTheSelectionPictureOfThe"),
  weight: -4,
  problem: () => useDocumentStore.getState().selection.length === 0 ? t("commandMenu.nothingIsSelected") : null,
  kind: EMenuControl.CHOICE,
  options: () => AREA_CHOICES.map(({ value, label }) => ({ id: value, label, set: () => useExportStore.getState().setArea(value) })),
  read: () => useExportStore.getState().area,
};

/**
 * @description
 * Make the row that puts the options of the code back as they come. The server stays, and so do the names of a script.
 *
 * @returns The item
 */
export function toResetOptionsItem(): IMenuItem {
  const { pawn } = useExportStore.getState().settings;
  const defaults = toInitialPawn(pawn, isScripted());
  const used = { ...pawn, variables: toUsedVariables(pawn.variables, isScripted()) };

  return {
    id: "export:reset",
    group: EMenuGroup.EXPORT,
    title: t("commandMenu.resetTheOptions"),
    place: PLACES.pawn,
    words: t("commandMenu.export.defaults"),
    problem: isSameOptions(used, defaults) ? t("commandMenu.theyAreAsTheyCome") : null,
    returns: true,
    run: () => useExportStore.getState().setPawn(defaults),
  };
}
