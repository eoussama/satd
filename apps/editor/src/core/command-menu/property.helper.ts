import type { TNullable } from "@eoussama/core";

import type { TProperty } from "../enums/property.enum.ts";
import type { TTextDrawEdit } from "../properties/edit.helper.ts";
import type { TFrameKey } from "../types/frame-field.type.ts";
import type { IMenuChoice, IMenuColor, IMenuNumbers, IMenuOption, IMenuSwitch, IMenuText, TMenuControl } from "../types/menu.type.ts";
import type { IColorField, IField, INumberField, TToggleField } from "../types/property.type.ts";

import { invariant } from "@eoussama/core";
import { VEHICLE_COLORS } from "@satd/catalog";
import { t } from "@satd/language";
import { EAlignment, isSpriteFont } from "@satd/model";

import { useDocumentStore } from "../../state/document.state.ts";
import { ALIGNMENT_FIELD, CLICK_FIELD, COLOR_FIELDS, EVEN_WIDTHS_FIELD, FONT_FIELD, TEXT_FIELD, TEXTURE_FIELD, TOGGLE_FIELDS } from "../consts/fields.const.ts";
import { FRAME_FIELDS } from "../consts/frame-fields.const.ts";
import { VIEW_OPTIONS } from "../consts/model-view.const.ts";
import { NUMBER_FIELDS } from "../consts/number-fields.const.ts";
import { FONT_OPTIONS, SCOPE_OPTIONS } from "../consts/options.const.ts";
import { SCOPE_ACTIONS } from "../consts/scope.const.ts";
import { NO_VEHICLE_COLOR } from "../consts/vehicle.const.ts";
import { giveName } from "../document/rename.helper.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { EProperty } from "../enums/property.enum.ts";
import { giveGroupName } from "../group/change.helper.ts";
import { changeFrame, getFrameNumbers, readFrame, setFrame } from "../group/frame.helper.ts";
import { getSelectedGroup, getSelectedUnits } from "../group/unit.helper.ts";
import { setScope } from "../layers/reorder.helper.ts";
import { getModelName } from "../model/name.helper.ts";
import { formatModel } from "../model/number.helper.ts";
import { isView, toViewEdit } from "../model/turn.helper.ts";
import { getVehicleColor } from "../model/vehicle-color.helper.ts";
import { getSharedNamed, toFollowEdit } from "../palette/field.helper.ts";
import { toSetEdit } from "../properties/edit.helper.ts";
import { getSharedIgnoredReason } from "../properties/ignored.helper.ts";
import { getSharedTextSizeMeaning } from "../properties/meaning.helper.ts";
import { isMixed } from "../properties/mixed.helper.ts";
import { clampNumber, holdNumber } from "../properties/number.helper.ts";
import { changeField, getSharedField, updateFieldGesture } from "../properties/readers.helper.ts";
import { checkName } from "../textdraw/name.helper.ts";
import { toModelOptions, toSpriteOptions } from "./library.helper.ts";
import { toPieceControls } from "./piece.helper.ts";
import { readMenuSettings, readSelected, toDocumentTrial } from "./trial.helper.ts";
import { readNumbers } from "./value.helper.ts";



/**
 * @description
 * What is said of a property while there is nothing it could be set for
 */
const NOTHING_SELECTED = t("commandMenu.nothingIsSelected");

/**
 * @description
 * What the properties are found by beside their names: where they are in the editor
 */
const PLACE = t("commandMenu.property.properties");

/**
 * @description
 * What the control of a property has that is told where it is made, and not worked out from its fields
 */
type TPropertyInit = Pick<TMenuControl, "rare" | "title" | "words">;

/**
 * @description
 * Read a value the selected TextDraws share, of those the game reads it for, as the properties show it
 *
 * @param field - The value, as the properties edit it
 * @returns The value, or null when it differs among them or nothing is selected
 */
function readShared<T>(field: Pick<IField<T>, "isOf" | "property" | "read">): TNullable<T> {
  const value = getSharedField(readSelected(), field);

  return isMixed(value) ? null : value;
}

/**
 * @description
 * Read which of the values of a choice the selected TextDraws share
 *
 * @param field - The value, as the properties edit it
 * @returns What tells the value from the others, or null when it differs among them or nothing is selected
 */
function readOption(field: Pick<IField<number | string>, "isOf" | "property" | "read">): TNullable<string> {
  const value = readShared(field);

  return value === null ? null : String(value);
}

/**
 * @description
 * Tell why a property cannot be set now: nothing is selected, or the game does not read it for what is.
 * Whoever has the settings show what the game ignores can set that too, as in the properties.
 *
 * @param property - The property
 * @returns The reason, or null when it can
 */
function explain(property: TProperty): TNullable<string> {
  const textdraws = readSelected();

  if (textdraws.length === 0) {
    return NOTHING_SELECTED;
  }

  // The reason is a sentence beside the property, and a few words at the end of a row.
  return readMenuSettings().editor.showIgnored ? null : getSharedIgnoredReason(property, textdraws)?.replace(/[.。]$/, "") ?? null;
}

/**
 * @description
 * What the control of a property has whatever kind of value it is
 *
 * @param property - The property
 * @param id - What tells the control from the others
 * @param init - What it is called
 * @returns The part of the control
 */
function toBase(property: TProperty, id: string, init: TPropertyInit): TPropertyInit & Pick<TMenuControl, "group" | "id" | "place" | "problem"> {
  return { id: `property:${id}`, group: EMenuGroup.PROPERTIES, place: PLACE, problem: () => explain(property), ...init };
}

/**
 * @description
 * Make the control of numbers of the selected TextDraws that belong together
 *
 * @param property - The property
 * @param id - What tells the control from the others
 * @param init - What it is called, and an example of what is typed
 * @param fields - The numbers, each as the properties edit it, with what it is called on its own
 * @param offers - Numbers to pick from
 * @returns The control
 */
function toNumbers(property: TProperty, id: string, init: TPropertyInit & Pick<IMenuNumbers, "example">, fields: ReadonlyArray<readonly [label: string, field: INumberField]>, offers: ReadonlyArray<number> = []): IMenuNumbers {
  const [first] = fields;

  invariant(first, `The property ${property} has no number`);

  /**
   * @description
   * Make the change that gives a TextDraw the numbers, each as the game holds it
   *
   * @param values - The numbers
   * @returns The change
   */
  const toEdit = (values: ReadonlyArray<number>): TTextDrawEdit => textdraw => fields.reduce((edited, [, field], index) => {
    const value = values[index];

    return value === undefined ? edited : toSetEdit(field, holdNumber(value, field))(edited);
  }, textdraw);

  return {
    ...toBase(property, id, init),
    kind: EMenuControl.NUMBERS,
    example: init.example,
    parts: fields.map(([label, field]) => ({ label, limits: field })),
    offers: offers.map(value => ({ values: [value] })),
    read: () => fields.map(([, field]) => readShared(field)),
    write: values => changeField(first[1], toEdit(values)),
    show: values => updateFieldGesture(first[1], toEdit(values)),
    trial: toDocumentTrial(first[1].action),
  };
}

/**
 * @description
 * Make the control of a color of the selected TextDraws
 *
 * @param property - The property
 * @param field - The color, as the properties edit it
 * @param words - What else people call it
 * @returns The control
 */
function toColor(property: TProperty, field: IColorField, words: string): IMenuColor {
  return {
    ...toBase(property, property, { title: field.title, words }),
    kind: EMenuControl.COLOR,
    read: () => readShared(field),
    write: color => changeField(field, toSetEdit(field, color)),
    show: color => updateFieldGesture(field, toSetEdit(field, color)),
    following: {
      read: () => getSharedNamed(readSelected(), field),
      write: named => changeField(field, toFollowEdit(field, named)),
      show: named => updateFieldGesture(field, toFollowEdit(field, named)),
    },
    trial: toDocumentTrial(field.action),
  };
}

/**
 * @description
 * Make the control of something the selected TextDraws have on or off
 *
 * @param property - The property
 * @param id - What tells the control from the others
 * @param field - What is on or off, as the properties edit it
 * @param init - What it is called
 * @returns The control
 */
function toSwitch(property: TProperty, id: string, field: TToggleField, init: TPropertyInit): IMenuSwitch {
  return {
    ...toBase(property, id, init),
    kind: EMenuControl.SWITCH,
    read: () => readShared(field),
    write: isOn => changeField(field, toSetEdit(field, isOn)),
  };
}

/**
 * @description
 * Make a value of a property that has a few
 *
 * @param field - The property, as the properties edit it
 * @param value - The value
 * @param option - What the value is called
 * @returns The value, as something to pick
 */
function toOption<T extends number | string>(field: IField<T>, value: T, option: Pick<IMenuOption, "heading" | "label" | "mark" | "words">): IMenuOption {
  return {
    id: String(value),
    ...option,
    set: () => changeField(field, toSetEdit(field, value)),
    show: () => updateFieldGesture(field, toSetEdit(field, value)),
  };
}

/**
 * @description
 * Read a number that is typed for a choice whose values are numbers, whether or not it lists that one. It is brought within
 * what the game holds, as the properties do with one that is typed there.
 *
 * @param field - The number, as the properties edit it
 * @param text - What is typed
 * @param describe - Tells what the number is called, and which picture it has
 * @returns The value, or null when no number is typed
 */
function takeNumber(field: INumberField, text: string, describe: (number: number) => Pick<IMenuOption, "label" | "mark">): TNullable<IMenuOption> {
  const [typed] = readNumbers(text, 1) ?? [];

  if (typed === undefined) {
    return null;
  }

  const number = clampNumber(typed, field);

  return toOption(field, number, describe(number));
}

/**
 * @description
 * What else people call each font, by its number
 */
const FONT_WORDS: ReadonlyArray<string> = [t("commandMenu.gothicBlackletterDiploma"), t("commandMenu.aharoniSubtitlesDefault"), t("commandMenu.gothicMenuWide"), t("commandMenu.headingGtaLogo"), t("commandMenu.imageTexturePicture"), t("commandMenu.3dVehicleSkin")];

/**
 * @description
 * The fonts, as values to pick
 */
const FONTS: ReadonlyArray<IMenuOption> = FONT_OPTIONS.map(({ value, label, group }) => toOption(FONT_FIELD, value, { label, heading: group, words: FONT_WORDS[value] }));

/**
 * @description
 * The sides text is aligned to, as values to pick
 */
const ALIGNMENTS: ReadonlyArray<IMenuOption> = [
  toOption(ALIGNMENT_FIELD, EAlignment.LEFT, { label: t("commandMenu.property.left") }),
  toOption(ALIGNMENT_FIELD, EAlignment.CENTER, { label: t("commandMenu.property.center"), words: t("commandMenu.property.middle") }),
  toOption(ALIGNMENT_FIELD, EAlignment.RIGHT, { label: t("commandMenu.property.right") }),
];

/**
 * @description
 * Make the control of one of the two colors of a vehicle: a number of the palette, which is picked by its color or typed
 *
 * @param field - The number, as the properties edit it
 * @returns The control
 */
function toVehicleColor(field: INumberField): IMenuChoice {
  const toLabel = (number: number): Pick<IMenuOption, "label" | "mark"> => ({
    label: number === NO_VEHICLE_COLOR ? t("commandMenu.property.none") : t("commandMenu.colorNumber", { number }),
    mark: { kind: EMenuMark.COLOR, color: getVehicleColor(number) },
  });
  const options: ReadonlyArray<IMenuOption> = [
    toOption(field, NO_VEHICLE_COLOR, { ...toLabel(NO_VEHICLE_COLOR), words: t("commandMenu.asItComesNotSet") }),
    ...VEHICLE_COLORS.map((_, number) => toOption(field, number, toLabel(number))),
  ];

  return {
    ...toBase(EProperty.VEHICLE_COLORS, field.title.toLowerCase().replaceAll(" ", "-"), { title: field.title, words: t("commandMenu.paintCarColorPalette") }),
    kind: EMenuControl.CHOICE,
    placeholder: t("commandMenu.searchByNumber"),
    options: () => options,
    read: () => readOption(field),
    describe: () => {
      const number = readShared(field);

      return number === null ? t("commandMenu.property.mixed") : number === NO_VEHICLE_COLOR ? t("commandMenu.property.none") : String(number);
    },
    take: text => takeNumber(field, text, toLabel),
    trial: toDocumentTrial(field.action),
  };
}

/**
 * @description
 * The two colors of a vehicle
 */
const VEHICLE_CONTROLS: ReadonlyArray<TMenuControl> = [toVehicleColor(NUMBER_FIELDS.vehicleColor1), toVehicleColor(NUMBER_FIELDS.vehicleColor2)];

/**
 * @description
 * The model of a preview, picked among all there are or typed as a number
 */
const MODEL_CONTROL: IMenuChoice = {
  ...toBase(EProperty.PREVIEW, "model", { title: t("commandMenu.property.model"), words: t("commandMenu.titleVehicleCarSkinWeaponObjectNumber", { title: NUMBER_FIELDS.model.title }) }),
  kind: EMenuControl.CHOICE,
  placeholder: t("commandMenu.searchByNameOrNumber"),
  options: toModelOptions(
    model => changeField(NUMBER_FIELDS.model, toSetEdit(NUMBER_FIELDS.model, model)),
    model => updateFieldGesture(NUMBER_FIELDS.model, toSetEdit(NUMBER_FIELDS.model, model)),
  ),
  read: () => readOption(NUMBER_FIELDS.model),
  describe: () => {
    const model = readShared(NUMBER_FIELDS.model);

    return model === null ? t("commandMenu.property.mixed") : formatModel(model, getModelName(model));
  },
  take: text => takeNumber(NUMBER_FIELDS.model, text, model => ({ label: formatModel(model, getModelName(model)), mark: { kind: EMenuMark.MODEL, model } })),
  trial: toDocumentTrial(NUMBER_FIELDS.model.action),
};

/**
 * @description
 * The texture of a sprite, which its text names, picked among all that are known or typed as library:texture
 */
const TEXTURE_CONTROL: IMenuChoice = {
  ...toBase(EProperty.TEXT, "texture", { title: t("commandMenu.property.texture"), words: t("commandMenu.spriteImagePictureIconTxd") }),
  kind: EMenuControl.CHOICE,
  placeholder: t("commandMenu.searchLibrariesAndTextures"),
  problem: () => {
    const textdraws = readSelected();

    return textdraws.length === 0 ? NOTHING_SELECTED : textdraws.some(textdraw => isSpriteFont(textdraw.font)) ? null : t("commandMenu.onlyASpriteHasATexture");
  },
  options: toSpriteOptions(
    text => changeField(TEXTURE_FIELD, toSetEdit(TEXTURE_FIELD, text)),
    text => updateFieldGesture(TEXTURE_FIELD, toSetEdit(TEXTURE_FIELD, text)),
  ),
  read: () => readShared(TEXTURE_FIELD),
  describe: () => readShared(TEXTURE_FIELD) ?? t("commandMenu.property.mixed"),
  take: text => /^\s*[^\s:]+:[^\s:]+\s*$/.test(text) ? toOption(TEXTURE_FIELD, text.trim(), { label: text.trim() }) : null,
  trial: toDocumentTrial(TEXTURE_FIELD.action),
};

/**
 * @description
 * The ready views a model preview is turned to
 */
const VIEW_CONTROL: IMenuChoice = {
  ...toBase(EProperty.PREVIEW, "ready-view", { title: t("commandMenu.property.readyView"), words: t("commandMenu.turnRotateFrontSideBack") }),
  kind: EMenuControl.CHOICE,
  options: () => VIEW_OPTIONS.map(([view, label]) => ({
    id: view,
    label,
    set: () => changeField(NUMBER_FIELDS.rotationX, toViewEdit(view)),
    show: () => updateFieldGesture(NUMBER_FIELDS.rotationX, toViewEdit(view)),
  })),
  read: () => VIEW_OPTIONS.find(([view]) => readShared({ property: EProperty.PREVIEW, read: textdraw => isView(textdraw.preview.rotation, view) }) === true)?.[0] ?? null,
  describe: () => "",
  trial: toDocumentTrial(NUMBER_FIELDS.rotationX.action),
};

/**
 * @description
 * The name of the selected TextDraw or group, which is given to one
 */
const NAME_CONTROL: IMenuText = {
  ...toBase(EProperty.NAME, EProperty.NAME, { title: t("commandMenu.property.name"), words: t("commandMenu.renameVariableGroupName") }),
  kind: EMenuControl.TEXT,
  problem: () => {
    const { length } = getSelectedUnits();

    return length === 0 ? NOTHING_SELECTED : length > 1 ? t("commandMenu.aNameIsGivenToOneTextdraw") : null;
  },
  read: () => {
    const group = getSelectedGroup();

    return group === null ? readShared({ property: EProperty.NAME, read: textdraw => textdraw.name }) : group.name;
  },
  check: (name) => {
    const [textdraw] = readSelected();

    return textdraw === undefined || getSelectedGroup() !== null ? null : checkName(useDocumentStore.getState().history.present.state, textdraw.id, name);
  },
  write: (name) => {
    const [textdraw] = readSelected();
    const group = getSelectedGroup();

    if (group !== null) {
      giveGroupName(group.id, name);
    }
    else if (textdraw !== undefined) {
      giveName(textdraw.id, name);
    }
  },
};

/**
 * @description
 * Check if a group is among what is selected
 *
 * @returns True if it is, false otherwise
 */
function hasGroup(): boolean {
  return useDocumentStore.getState().selectedGroups.length > 0;
}

/**
 * @description
 * Make the control of numbers of the frame around what is selected while a group is among that, as the properties have them
 *
 * @param id - What tells the control from the others
 * @param init - What it is called, and an example of what is typed
 * @param keys - The numbers
 * @returns The control
 */
function toFrameNumbers(id: string, init: TPropertyInit & Pick<IMenuNumbers, "example">, keys: ReadonlyArray<TFrameKey>): IMenuNumbers {
  const fields = keys.map(key => FRAME_FIELDS[key]);
  const [first] = fields;

  invariant(first, `The frame has no number for ${id}`);

  const toNumbersOf = (values: ReadonlyArray<number>): Partial<Record<TFrameKey, number>> => Object.fromEntries(keys.flatMap((key, index) => values[index] === undefined ? [] : [[key, values[index]]]));

  return {
    ...toBase(EProperty.POSITION, id, init),
    problem: () => readSelected().length === 0 ? NOTHING_SELECTED : hasGroup() ? null : t("commandMenu.noGroupIsSelected"),
    kind: EMenuControl.NUMBERS,
    example: init.example,
    parts: fields.map(({ key, min }) => ({ label: key, limits: { min } })),
    read: () => {
      const held = readFrame();

      return keys.map(key => held === null ? null : getFrameNumbers(held)[key]);
    },
    write: values => changeFrame(first.action, toNumbersOf(values)),
    show: (values) => {
      const { beginGesture, cancelGesture, updateGesture } = useDocumentStore.getState();

      // The frame is found where everything is as it was, and not where the numbers before these put it.
      cancelGesture();
      beginGesture(first.action);

      const held = readFrame();

      if (held !== null) {
        updateGesture(document => setFrame(document, held, toNumbersOf(values)));
      }
    },
    trial: toDocumentTrial(first.action),
  };
}

/**
 * @description
 * Take a control of the position of each TextDraw for one of the place of the frame while a group is selected: what is in it is placed as one
 *
 * @param each - The control of the position of each
 * @param frame - The control of the frame
 * @returns The control that is the one or the other
 */
function toPlaceControl(each: IMenuNumbers, frame: IMenuNumbers): IMenuNumbers {
  const pick = (): IMenuNumbers => hasGroup() ? frame : each;

  return {
    ...each,
    problem: () => pick().problem?.() ?? null,
    read: () => pick().read(),
    write: values => pick().write(values),
    show: values => pick().show?.(values),
  };
}

/**
 * @description
 * The controls of the frame around what is selected
 */
const FRAME_CONTROLS = {
  place: toFrameNumbers("frame", { title: t("commandMenu.property.position"), example: "320 240" }, ["x", "y"]),
  x: toFrameNumbers("frame-x", { title: t("commandMenu.property.positionX"), example: "320" }, ["x"]),
  y: toFrameNumbers("frame-y", { title: t("commandMenu.property.positionY"), example: "240" }, ["y"]),
  size: toFrameNumbers("frame-size", { title: t("commandMenu.sizeOfTheGroup"), words: t("commandMenu.widthHeightScaleTheGroupDimensions"), example: "200 80" }, ["width", "height"]),
} as const;

/**
 * @description
 * Whom the selected TextDraws are made for
 */
const SCOPE_CONTROL: IMenuChoice = {
  ...toBase(EProperty.SCOPE, EProperty.SCOPE, { title: t("commandMenu.property.scope"), words: t("commandMenu.property.serverPlayer") }),
  kind: EMenuControl.CHOICE,
  options: () => SCOPE_OPTIONS.map(({ value, label }) => ({
    id: String(value),
    label,
    set: () => {
      const { selection, change } = useDocumentStore.getState();

      change(SCOPE_ACTIONS[value], document => setScope(document, selection, value));
    },
  })),
  read: () => readOption({ property: EProperty.SCOPE, read: textdraw => textdraw.scope }),
};

/**
 * @description
 * The text of the selected TextDraws, as a script passes it
 */
const TEXT_CONTROL: IMenuText = {
  ...toBase(EProperty.TEXT, EProperty.TEXT, { title: t("commandMenu.property.text"), words: t("commandMenu.stringContentWordsLetters") }),
  kind: EMenuControl.TEXT,
  read: () => readShared(TEXT_FIELD),
  write: text => changeField(TEXT_FIELD, toSetEdit(TEXT_FIELD, text)),
  show: text => updateFieldGesture(TEXT_FIELD, toSetEdit(TEXT_FIELD, text)),
  trial: toDocumentTrial(TEXT_FIELD.action),
};

/**
 * @description
 * Give what sets every property of the selected TextDraws, under the property. Whoever adds a property is told by the type checker
 * that it is to be set from the command menu too. What the two values of the text size are called depends on what is selected,
 * as it does in the properties.
 *
 * @returns The controls of each property
 */
export function toPropertyControls(): Readonly<Record<TProperty, ReadonlyArray<TMenuControl>>> {
  const size = getSharedTextSizeMeaning(readSelected());
  const { positionX, positionY, letterX, letterY, sizeX, sizeY, rotationX, rotationY, rotationZ } = NUMBER_FIELDS;

  return {
    [EProperty.NAME]: [NAME_CONTROL],
    [EProperty.SCOPE]: [SCOPE_CONTROL],
    [EProperty.FONT]: [{
      ...toBase(EProperty.FONT, EProperty.FONT, { title: FONT_FIELD.title, words: t("commandMenu.typefaceKindLettering") }),
      kind: EMenuControl.CHOICE,
      placeholder: t("commandMenu.searchTheFonts"),
      options: () => FONTS,
      read: () => readOption(FONT_FIELD),
      trial: toDocumentTrial(FONT_FIELD.action),
    }],
    [EProperty.TEXT]: [TEXT_CONTROL, TEXTURE_CONTROL],
    [EProperty.POSITION]: [
      toPlaceControl(toNumbers(EProperty.POSITION, EProperty.POSITION, { title: t("commandMenu.property.position"), words: t("commandMenu.placeMoveMoveToCoordinatesXy"), example: "320 240" }, [["x", positionX], ["y", positionY]]), FRAME_CONTROLS.place),
      toPlaceControl(toNumbers(EProperty.POSITION, "position-x", { title: positionX.title, words: t("commandMenu.property.xHorizontal"), rare: true, example: "320" }, [["x", positionX]]), FRAME_CONTROLS.x),
      toPlaceControl(toNumbers(EProperty.POSITION, "position-y", { title: positionY.title, words: t("commandMenu.property.yVertical"), rare: true, example: "240" }, [["y", positionY]]), FRAME_CONTROLS.y),
      FRAME_CONTROLS.size,
    ],
    [EProperty.LETTER_SIZE]: [
      toNumbers(EProperty.LETTER_SIZE, EProperty.LETTER_SIZE, { title: t("commandMenu.property.letterSize"), words: t("commandMenu.lettersFontSizeScaleTextScaleBigger"), example: "0.3 1.5" }, [["x", letterX], ["y", letterY]]),
      toNumbers(EProperty.LETTER_SIZE, "letter-size-x", { title: letterX.title, words: t("commandMenu.property.letterWidth"), rare: true, example: "0.3" }, [["x", letterX]]),
      toNumbers(EProperty.LETTER_SIZE, "letter-size-y", { title: letterY.title, words: t("commandMenu.property.letterHeight"), rare: true, example: "1.5" }, [["y", letterY]]),
    ],
    [EProperty.TEXT_SIZE]: [
      toNumbers(EProperty.TEXT_SIZE, EProperty.TEXT_SIZE, { title: t("commandMenu.property.textSize"), words: t("commandMenu.sizeWidthHeightBoxSizeDimensions"), example: "480 20" }, [["x", sizeX], ["y", sizeY]]),
      toNumbers(EProperty.TEXT_SIZE, "text-size-x", { title: size.x.label.length === 1 ? sizeX.title : size.x.label, words: t("commandMenu.titleSizeX", { title: sizeX.title }), rare: true, example: "480" }, [["x", sizeX]]),
      toNumbers(EProperty.TEXT_SIZE, "text-size-y", { title: size.y.label.length === 1 ? sizeY.title : size.y.label, words: t("commandMenu.titleSizeY", { title: sizeY.title }), rare: true, example: "20" }, [["y", sizeY]]),
    ],
    [EProperty.ALIGNMENT]: [{
      ...toBase(EProperty.ALIGNMENT, EProperty.ALIGNMENT, { title: ALIGNMENT_FIELD.title, words: t("commandMenu.alignTheTextJustify") }),
      kind: EMenuControl.CHOICE,
      options: () => ALIGNMENTS,
      read: () => readOption(ALIGNMENT_FIELD),
      trial: toDocumentTrial(ALIGNMENT_FIELD.action),
    }],
    [EProperty.COLOR]: [toColor(EProperty.COLOR, COLOR_FIELDS.color, t("commandMenu.textColorTintTintOfTheModel"))],
    [EProperty.USE_BOX]: [toSwitch(EProperty.USE_BOX, EProperty.USE_BOX, TOGGLE_FIELDS.useBox, { title: t("commandMenu.property.box"), words: t("commandMenu.useBoxRectangleFill") })],
    [EProperty.BOX_COLOR]: [toColor(EProperty.BOX_COLOR, COLOR_FIELDS.boxColor, t("commandMenu.fillRectangleColorBoxBackground"))],
    [EProperty.OUTLINE]: [toNumbers(EProperty.OUTLINE, EProperty.OUTLINE, { title: NUMBER_FIELDS.outline.title, words: t("commandMenu.outlineSizeBorderStrokeEdge"), example: "1" }, [[t("commandMenu.property.theSize"), NUMBER_FIELDS.outline]], [0, 1, 2, 3])],
    [EProperty.SHADOW]: [toNumbers(EProperty.SHADOW, EProperty.SHADOW, { title: NUMBER_FIELDS.shadow.title, words: t("commandMenu.shadowSizeDropShadow"), example: "2" }, [[t("commandMenu.property.theSize"), NUMBER_FIELDS.shadow]], [0, 1, 2, 3])],
    [EProperty.BACKGROUND_COLOR]: [toColor(EProperty.BACKGROUND_COLOR, COLOR_FIELDS.backgroundColor, t("commandMenu.outlineColorShadowColorColorBehindThe"))],
    [EProperty.PROPORTIONAL]: [
      toSwitch(EProperty.PROPORTIONAL, "even-widths", EVEN_WIDTHS_FIELD, { title: EVEN_WIDTHS_FIELD.title, words: t("commandMenu.fixedWidthMonospaceLetterWidthSpacing") }),
      // The same, as the game has it. Each says whether it is on by its own name, so neither is ever read as the other.
      toSwitch(EProperty.PROPORTIONAL, EProperty.PROPORTIONAL, TOGGLE_FIELDS.proportional, { title: TOGGLE_FIELDS.proportional.title, words: t("commandMenu.proportionalLettersEachLetterItsOwnWidth"), rare: true }),
    ],
    [EProperty.SELECTABLE]: [toSwitch(EProperty.SELECTABLE, EProperty.SELECTABLE, CLICK_FIELD, { title: CLICK_FIELD.title, words: t("commandMenu.titleClickableClickButton", { title: TOGGLE_FIELDS.selectable.title }) })],
    [EProperty.PREVIEW]: [
      MODEL_CONTROL,
      VIEW_CONTROL,
      toNumbers(EProperty.PREVIEW, "rotation", { title: t("commandMenu.property.rotation"), words: t("commandMenu.turnRotateAngle"), example: "-15 0 -35" }, [["x", rotationX], ["y", rotationY], ["z", rotationZ]]),
      ...[rotationX, rotationY, rotationZ].map(field => toNumbers(EProperty.PREVIEW, field.title.toLowerCase().replaceAll(" ", "-"), { title: field.title, rare: true, example: "-35" }, [[field.label.toLowerCase(), field]])),
      toNumbers(EProperty.PREVIEW, "zoom", { title: NUMBER_FIELDS.zoom.title, words: t("commandMenu.cameraDistanceModelZoom"), example: "1.5" }, [[t("commandMenu.property.theZoom"), NUMBER_FIELDS.zoom]]),
    ],
    [EProperty.VEHICLE_COLORS]: VEHICLE_CONTROLS,
  };
}

/**
 * @description
 * List what sets the properties of what is selected. Of what is ready-made they are what is set on it as a whole, its name, its place and whom it is made for:
 * what its parts have is a mix of them, as in the properties.
 *
 * @returns The controls
 */
export function listPropertyControls(): ReadonlyArray<TMenuControl> {
  const pieces = toPieceControls();
  const controls = toPropertyControls();

  return pieces.length === 0
    ? Object.values(controls).flat()
    : [...controls[EProperty.NAME], ...pieces, ...controls[EProperty.POSITION], ...controls[EProperty.SCOPE]];
}
