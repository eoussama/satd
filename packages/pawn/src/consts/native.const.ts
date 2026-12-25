import type { TNullable } from "@eoussama/core";
import type { TScope } from "@satd/model";

import type { TPawnArgument, TPawnCall, TPawnProperty, TPawnTarget, TPawnType } from "../enums/index.ts";
import type { IPawnNative, IPawnParameter } from "../types/index.ts";

import { EScope } from "@satd/model";

import { EPawnArgument, EPawnCall, EPawnProperty, EPawnTarget, EPawnType } from "../enums/index.ts";



/**
 * @description
 * A setter as the includes declare it: what follows TextDraw or PlayerTextDraw in its names, and its parameters
 */
interface ISetter {

  /**
   * @description
   * The property the setter sets
   */
  readonly property: TPawnProperty;

  /**
   * @description
   * The end of its name in the includes of SA-MP
   */
  readonly samp: string;

  /**
   * @description
   * The end of the name the standard library of open.mp prefers
   */
  readonly openMp: string;

  /**
   * @description
   * The ends of the other names the standard library of open.mp declares for it
   */
  readonly others: ReadonlyArray<string>;

  /**
   * @description
   * The names of the streamer plugin's own natives for it, the global one and then the per-player one
   */
  readonly streamer: readonly [string, string];

  /**
   * @description
   * Its parameters, in order
   */
  readonly parameters: ReadonlyArray<IPawnParameter>;
}

/**
 * @description
 * Describe a parameter
 *
 * @param argument - The value of the TextDraw the parameter gives
 * @param type - What the parameter takes
 * @param names - What the includes call the parameter
 * @param fallback - The value the includes give it when a call leaves it out
 * @returns The parameter
 */
function toParameter(argument: TPawnArgument, type: TPawnType, names: ReadonlyArray<string>, fallback: TNullable<number> = null): IPawnParameter {
  return { argument, type, names, fallback };
}

/**
 * @description
 * The position a TextDraw is created at or moved to
 */
const POSITION: ReadonlyArray<IPawnParameter> = [
  toParameter(EPawnArgument.X, EPawnType.FLOAT, ["x"]),
  toParameter(EPawnArgument.Y, EPawnType.FLOAT, ["y"]),
];

/**
 * @description
 * The text a TextDraw is created with or given later
 */
const TEXT = toParameter(EPawnArgument.TEXT, EPawnType.STRING, ["text", "string", "format"]);

/**
 * @description
 * What a function that creates a TextDraw takes, after the player if it is a per-player one:
 * the position and the text
 */
export const CREATE_PARAMETERS: ReadonlyArray<IPawnParameter> = [...POSITION, TEXT];

/**
 * @description
 * The setters, in the order scripts and most editors write them in after a create
 */
const SETTERS: ReadonlyArray<ISetter> = [
  {
    property: EPawnProperty.LETTER_SIZE,
    samp: "LetterSize",
    openMp: "LetterSize",
    others: [],
    streamer: ["DynamicTextDrawLetterSize", "DynamicPlayerTextDrawLetterSize"],
    parameters: [
      toParameter(EPawnArgument.LETTER_WIDTH, EPawnType.FLOAT, ["x", "width"]),
      toParameter(EPawnArgument.LETTER_HEIGHT, EPawnType.FLOAT, ["y", "height"]),
    ],
  },
  {
    property: EPawnProperty.TEXT_SIZE,
    samp: "TextSize",
    openMp: "TextSize",
    others: [],
    streamer: ["DynamicTextDrawTextSize", "DynamicPlayerTextDrawTextSize"],
    parameters: [
      toParameter(EPawnArgument.TEXT_WIDTH, EPawnType.FLOAT, ["x", "width"]),
      toParameter(EPawnArgument.TEXT_HEIGHT, EPawnType.FLOAT, ["y", "height"]),
    ],
  },
  {
    property: EPawnProperty.ALIGNMENT,
    samp: "Alignment",
    openMp: "Alignment",
    others: [],
    streamer: ["DynamicTextDrawAlignment", "DynamicPlayerTextDrawAlignment"],
    parameters: [toParameter(EPawnArgument.ALIGNMENT, EPawnType.ALIGNMENT, ["alignment"])],
  },
  {
    property: EPawnProperty.COLOR,
    samp: "Color",
    openMp: "Colour",
    others: [],
    streamer: ["DynamicTextDrawColour", "DynamicPlayerTextDrawColour"],
    parameters: [toParameter(EPawnArgument.COLOR, EPawnType.COLOR, ["color", "textColor", "textColour"])],
  },
  {
    property: EPawnProperty.USE_BOX,
    samp: "UseBox",
    openMp: "UseBox",
    others: [],
    streamer: ["DynamicTextDrawUseBox", "DynamicPlayerTextDrawUseBox"],
    parameters: [toParameter(EPawnArgument.USE_BOX, EPawnType.BOOLEAN, ["use", "enableBox", "boxEnabled"])],
  },
  {
    property: EPawnProperty.BOX_COLOR,
    samp: "BoxColor",
    openMp: "BoxColour",
    others: [],
    streamer: ["DynamicTextDrawBoxColour", "DynamicPlayerTextDrawBoxColor"],
    parameters: [toParameter(EPawnArgument.BOX_COLOR, EPawnType.COLOR, ["color", "boxColor", "boxColour"])],
  },
  {
    property: EPawnProperty.SHADOW,
    samp: "SetShadow",
    openMp: "SetShadow",
    others: [],
    streamer: ["DynamicTextDrawSetShadow", "DynamicPlayerTextDrawSetShadow"],
    parameters: [toParameter(EPawnArgument.SHADOW, EPawnType.INTEGER, ["size", "shadowSize"])],
  },
  {
    property: EPawnProperty.OUTLINE,
    samp: "SetOutline",
    openMp: "SetOutline",
    others: [],
    streamer: ["DynamicTextDrawSetOutline", "DynamicPlayerTextDrawSetOutline"],
    parameters: [toParameter(EPawnArgument.OUTLINE, EPawnType.INTEGER, ["size", "outlineSize"])],
  },
  {
    property: EPawnProperty.BACKGROUND_COLOR,
    samp: "BackgroundColor",
    openMp: "BackgroundColour",
    others: [],
    streamer: ["DynamicTextDrawBackgroundColour", "DynamicPlayerTextDrawBGColour"],
    parameters: [toParameter(EPawnArgument.BACKGROUND_COLOR, EPawnType.COLOR, ["color", "backgroundColor", "backgroundColour"])],
  },
  {
    property: EPawnProperty.FONT,
    samp: "Font",
    openMp: "Font",
    others: [],
    streamer: ["DynamicTextDrawFont", "DynamicPlayerTextDrawFont"],
    parameters: [toParameter(EPawnArgument.FONT, EPawnType.FONT, ["font"])],
  },
  {
    property: EPawnProperty.PROPORTIONAL,
    samp: "SetProportional",
    openMp: "SetProportional",
    others: [],
    streamer: ["DynamicTextDrawSetProportional", "DynPlayerTextSetProportional"],
    parameters: [toParameter(EPawnArgument.PROPORTIONAL, EPawnType.BOOLEAN, ["set", "proportional"])],
  },
  {
    property: EPawnProperty.SELECTABLE,
    samp: "SetSelectable",
    openMp: "SetSelectable",
    others: [],
    streamer: ["DynamicTextDrawSetSelectable", "DynamicPlayerTextDrawSelectable"],
    parameters: [toParameter(EPawnArgument.SELECTABLE, EPawnType.BOOLEAN, ["set", "selectable"])],
  },
  {
    property: EPawnProperty.PREVIEW_MODEL,
    samp: "SetPreviewModel",
    openMp: "SetPreviewModel",
    others: [],
    streamer: ["DynamicTextDrawSetPreviewModel", "DynamicPlayerTextDrawSetPrevMdl"],
    parameters: [toParameter(EPawnArgument.PREVIEW_MODEL, EPawnType.INTEGER, ["modelindex", "model"])],
  },
  {
    property: EPawnProperty.PREVIEW_ROTATION,
    samp: "SetPreviewRot",
    openMp: "SetPreviewRot",
    others: [],
    streamer: ["DynamicTextDrawSetPreviewRot", "DynamicPlayerTextDrawSetPrevRot"],
    parameters: [
      toParameter(EPawnArgument.PREVIEW_ROTATION_X, EPawnType.FLOAT, ["fRotX", "rotationX", "rotX"]),
      toParameter(EPawnArgument.PREVIEW_ROTATION_Y, EPawnType.FLOAT, ["fRotY", "rotationY", "rotY"]),
      toParameter(EPawnArgument.PREVIEW_ROTATION_Z, EPawnType.FLOAT, ["fRotZ", "rotationZ", "rotZ"]),
      toParameter(EPawnArgument.PREVIEW_ZOOM, EPawnType.FLOAT, ["fZoom", "zoom"], 1),
    ],
  },
  {
    property: EPawnProperty.PREVIEW_VEHICLE_COLORS,
    samp: "SetPreviewVehCol",
    openMp: "SetPreviewVehicleColours",
    others: ["SetPreviewVehicleColors"],
    streamer: ["DynamicTextDrawSetPreviewVehCol", "DynamicPlayerTextDrawPrevVehCol"],
    parameters: [
      toParameter(EPawnArgument.VEHICLE_COLOR_1, EPawnType.INTEGER, ["color1", "colour1"]),
      toParameter(EPawnArgument.VEHICLE_COLOR_2, EPawnType.INTEGER, ["color2", "colour2"]),
    ],
  },
];

/**
 * @description
 * Describe one function under one of its names.
 * A global function takes the handle first, and a per-player one the player and then the handle.
 *
 * @param call - What a call to the function does
 * @param scope - Whether the function is for global TextDraws or for per-player ones
 * @param parameters - The parameters of the function
 * @param property - The property the function sets, if it is a setter
 * @param extras - How many arguments follow the parameters that say nothing of the TextDraw
 * @returns The function
 */
function toNative(call: TPawnCall, scope: TScope, parameters: ReadonlyArray<IPawnParameter>, property: TNullable<TPawnProperty> = null, extras: number = 0): IPawnNative {
  const first = scope === EScope.PLAYER ? 1 : 0;

  return call === EPawnCall.CREATE
    ? { call, scope, property, handle: null, first, parameters, extras }
    : { call, scope, property, handle: first, first: first + 1, parameters, extras };
}

/**
 * @description
 * Describe a global function that takes a player before the handle, which only the ones that show a TextDraw
 * to a player or hide it from one do
 *
 * @param call - What a call to the function does
 * @param extras - How many arguments follow the handle that say nothing of the TextDraw
 * @returns The function
 */
function toPlayerFirst(call: TPawnCall, extras: number = 0): IPawnNative {
  return { call, scope: EScope.GLOBAL, property: null, handle: 1, first: 2, parameters: [], extras };
}

/**
 * @description
 * Every name of a setter, with what the function under that name takes
 *
 * @param setter - The setter to name
 * @returns The names, each with its function
 */
function toSetterNatives(setter: ISetter): Array<[string, IPawnNative]> {
  const { others, parameters, property, streamer: [dynamic, dynamicPlayer] } = setter;
  const global = toNative(EPawnCall.SETTER, EScope.GLOBAL, parameters, property);
  const player = toNative(EPawnCall.SETTER, EScope.PLAYER, parameters, property);

  return [
    ...[setter.samp, setter.openMp, ...others].flatMap((end): Array<[string, IPawnNative]> => [[`TextDraw${end}`, global], [`PlayerTextDraw${end}`, player]]),
    [dynamic, toNative(EPawnCall.SETTER, EScope.GLOBAL, parameters, property, 2)],
    [dynamicPlayer, toNative(EPawnCall.SETTER, EScope.PLAYER, parameters, property, 2)],
  ];
}

/**
 * @description
 * The TextDraw functions that change a TextDraw or show it, by every name they have: the names of SA-MP's
 * includes, both spellings of open.mp's standard library, and the streamer plugin's own natives.
 * The functions that only read a TextDraw are left out.
 */
export const PAWN_NATIVES: Readonly<Record<string, IPawnNative>> = Object.fromEntries<IPawnNative>([
  ["TextDrawCreate", toNative(EPawnCall.CREATE, EScope.GLOBAL, CREATE_PARAMETERS)],
  ["CreatePlayerTextDraw", toNative(EPawnCall.CREATE, EScope.PLAYER, CREATE_PARAMETERS)],
  ["CreateDynamicTextDraw", toNative(EPawnCall.CREATE, EScope.GLOBAL, CREATE_PARAMETERS)],
  ["CreateDynamicPlayerTextDraw", toNative(EPawnCall.CREATE, EScope.PLAYER, CREATE_PARAMETERS)],
  ...SETTERS.flatMap(toSetterNatives),
  ["TextDrawSetString", toNative(EPawnCall.STRING, EScope.GLOBAL, [TEXT])],
  ["PlayerTextDrawSetString", toNative(EPawnCall.STRING, EScope.PLAYER, [TEXT])],
  ["DynamicTextDrawSetString", toNative(EPawnCall.STRING, EScope.GLOBAL, [TEXT])],
  ["DynamicPlayerTextDrawSetString", toNative(EPawnCall.STRING, EScope.PLAYER, [TEXT])],
  ["TextDrawSetPos", toNative(EPawnCall.POSITION, EScope.GLOBAL, POSITION)],
  ["PlayerTextDrawSetPos", toNative(EPawnCall.POSITION, EScope.PLAYER, POSITION)],
  ["DynamicTextDrawSetPos", toNative(EPawnCall.POSITION, EScope.GLOBAL, POSITION, null, 2)],
  ["DynamicPlayerTextDrawSetPos", toNative(EPawnCall.POSITION, EScope.PLAYER, POSITION, null, 2)],
  ["TextDrawShowForPlayer", toPlayerFirst(EPawnCall.SHOW)],
  ["TextDrawShowForAll", toNative(EPawnCall.SHOW, EScope.GLOBAL, [])],
  ["PlayerTextDrawShow", toNative(EPawnCall.SHOW, EScope.PLAYER, [])],
  ["DynamicTextDrawShowForPlayer", toPlayerFirst(EPawnCall.SHOW, 2)],
  ["DynamicTextDrawShowForAll", toNative(EPawnCall.SHOW, EScope.GLOBAL, [], null, 2)],
  ["DynamicPlayerTextDrawShow", toNative(EPawnCall.SHOW, EScope.PLAYER, [], null, 2)],
  ["TextDrawHideForPlayer", toPlayerFirst(EPawnCall.HIDE)],
  ["TextDrawHideForAll", toNative(EPawnCall.HIDE, EScope.GLOBAL, [])],
  ["PlayerTextDrawHide", toNative(EPawnCall.HIDE, EScope.PLAYER, [])],
  ["DynamicTextDrawHideForPlayer", toPlayerFirst(EPawnCall.HIDE, 2)],
  ["DynamicTextDrawHideForAll", toNative(EPawnCall.HIDE, EScope.GLOBAL, [], null, 2)],
  ["DynamicPlayerTextDrawHide", toNative(EPawnCall.HIDE, EScope.PLAYER, [], null, 2)],
  ["TextDrawDestroy", toNative(EPawnCall.DESTROY, EScope.GLOBAL, [])],
  ["PlayerTextDrawDestroy", toNative(EPawnCall.DESTROY, EScope.PLAYER, [])],
  ["DestroyDynamicTextDraw", toNative(EPawnCall.DESTROY, EScope.GLOBAL, [], null, 2)],
  ["DestroyDynamicPlayerTextDraw", toNative(EPawnCall.DESTROY, EScope.PLAYER, [], null, 2)],
]);

/**
 * @description
 * The properties a script sets, in the order scripts and most editors write their setters in after a create:
 * letter size, text size, alignment, color, box, box color, shadow, outline, background color, font,
 * proportional, selectable, then what a model preview shows
 */
export const SETTER_ORDER: ReadonlyArray<TPawnProperty> = SETTERS.map(setter => setter.property);

/**
 * @description
 * The parameters of the setter of each property, in order
 */
export const SETTER_PARAMETERS: Readonly<Record<TPawnProperty, ReadonlyArray<IPawnParameter>>> = Object.fromEntries(
  SETTERS.map(setter => [setter.property, setter.parameters]),
) as Record<TPawnProperty, ReadonlyArray<IPawnParameter>>;

/**
 * @description
 * What follows TextDraw or PlayerTextDraw in the name of the setter of each property, for each server:
 * the one name SA-MP's includes have, and the one open.mp's standard library prefers.
 * The long name for the vehicle colors needs a compiler that keeps more than 31 characters of a name,
 * which the one open.mp ships does. open.mp's library declares the name SA-MP has for them too,
 * and it is the one to write for a compiler that keeps 31.
 */
export const SETTER_NAMES: Readonly<Record<TPawnTarget, Readonly<Record<TPawnProperty, string>>>> = {
  [EPawnTarget.SAMP]: Object.fromEntries(SETTERS.map(setter => [setter.property, setter.samp])) as Record<TPawnProperty, string>,
  [EPawnTarget.OPEN_MP]: Object.fromEntries(SETTERS.map(setter => [setter.property, setter.openMp])) as Record<TPawnProperty, string>,
};
