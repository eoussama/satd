import type { ITextures } from "@satd/raster";

import type {
  IAnimationKey,
  IAnimationTrack,
  IAxlePart,
  IBonePose,
  IClipPoint,
  IDrawState,
  IGameState,
  ILightColor,
  ILights,
  IModelTable,
  IModelTexture,
  IPicturePoint,
  IPosedSkin,
  IPreviewFiles,
  IPreviewIssue,
  IPreviewSource,
  IPreviewSubject,
  IQuaternion,
  IRenderedPreview,
  IScene,
  ISceneHighlight,
  ISceneMaterial,
  IScenePart,
  ISceneParts,
  ISceneReflection,
  ISun,
  ITarget,
  ITurnedPart,
  IVehicleHandling,
  IVehicleLayout,
  IVertex,
  IWheelArm,
  TAxis,
  TPartFlag,
  TPreviewKind,
  TPreviewProblem,
  TReflection,
  TSuspension,
} from "../src/index.ts";

import { invariant, isDefined, isObject } from "@eoussama/core";
import { APPROXIMATE_FONT_DATA } from "@satd/fonts";
import { buildDisplayList, ECommandKind } from "@satd/layout";
import { createTextDraw, EFont } from "@satd/model";
import { EGeometryFlag } from "@satd/models";
import { createSurface, EMPTY_TEXTURES, paintDisplayList } from "@satd/raster";
import { describe, expect, it } from "vitest";

import * as preview from "../src/index.ts";
import { buildClump, buildFrame, buildMaterial, buildSquare } from "./builders/clump.builder.ts";
import { buildObject, buildSkin } from "./builders/definition.builder.ts";
import { buildSource } from "./builders/source.builder.ts";



/**
 * @description
 * Compile-time check that a type is exported, which fails type checking when it is not
 *
 * @param _value - A value of the type, which is never given
 */
function expectType<T>(_value?: T): void { }

/**
 * @description
 * Freeze a value and everything it holds, so that changing any of it throws.
 * The bytes of a typed array cannot be frozen, and are left as they are.
 *
 * @param value - The value to freeze
 * @returns The same value, frozen
 */
function freeze<T>(value: T): T {
  if (ArrayBuffer.isView(value) || value instanceof Map) {
    return value;
  }

  if (isObject(value) || Array.isArray(value)) {
    Object.values(value).forEach(freeze);
  }

  return Object.freeze(value);
}

describe("the preview", () => {
  it("should export its constants, enums and helpers, and nothing else", () => {
    expect(Object.keys(preview).sort()).toEqual([
      "ADDED_REFLECTION_LEVEL",
      "ANIMATION_STEP",
      "AXLE_PARTS_BY_KIND",
      "AXLE_PARTS_BY_MODEL",
      "BAGGAGE_TRAILER_MODELS",
      "BLENDED_REFLECTION_LEVEL",
      "BLENDED_REFLECTION_PREFIX",
      "BOAT_GROUND_LIGHT",
      "BOAT_MARGIN",
      "BOAT_RADIUS_SCALE",
      "BOOT_TOP_SHARE",
      "CAMERA_POSITION",
      "CLIENT_LIGHT",
      "CLUMP_RADIUS",
      "COMBINE_MODEL",
      "COMBINE_WHEEL_LIFT",
      "COMBINE_WHEEL_SIZE",
      "DAY_GROUND_LIGHT",
      "DEFAULT_GAME_STATE",
      "DEPTH_MAX",
      "DOOR_TOP_SHARE",
      "DOUBLE_REAR_WHEELS_FLAG",
      "DOUBLE_WHEEL_OFFSET",
      "EAxis",
      "ENTITY_ALPHA_REFERENCE",
      "EPartFlag",
      "EPreviewKind",
      "EPreviewProblem",
      "EReflection",
      "ESuspension",
      "EXTRA_FRAMES",
      "FAR_PLANE",
      "FAR_SIDE_SHARE",
      "FAR_SIDE_SQUARED",
      "FIRST_OBJECT_MODEL",
      "FIRST_VEHICLE_MODEL",
      "FIRST_WEAPON_MODEL",
      "FRONT_WHEEL_FLAG",
      "GLOSS_SCALE",
      "HIDDEN_WHEELS",
      "HIGHLIGHT_DIRECTION",
      "HIGHLIGHT_LIGHT",
      "HIGHLIGHT_POWER",
      "HIGHLIGHT_SCALE",
      "HIGH_BOOT_FLAG",
      "IDENTITY_MATRIX",
      "KART_MODEL",
      "KART_WHEEL_WIDTH",
      "LAMP_MARKERS",
      "LAMP_TEXTURE",
      "LARGE_FAR_SIDE_SQUARED",
      "LARGE_LOW_DETAIL_SQUARED",
      "LAST_VEHICLE_MODEL",
      "LAST_WEAPON_MODEL",
      "LEAST_LIGHT",
      "LOW_DETAIL_SQUARED",
      "MAX_CUSTOM_COLLISION_SIZE",
      "MAX_SKIN_MODEL",
      "MODELED_WHEEL_SIZE",
      "NEAR_PLANE",
      "NIGHT_GROUND_LIGHT",
      "OBJECT_ALPHA_REFERENCE",
      "OBJECT_MARGIN",
      "OBJECT_RADIUS_SCALE",
      "PAINT_MARKERS",
      "PLACEHOLDER_MODEL",
      "PLACEHOLDER_TURN",
      "PLATE_BACK_DESIGN",
      "PLATE_BACK_TEXTURE",
      "PLATE_COLOR",
      "PLATE_TEXTURE",
      "PREVIEW_SIZE",
      "RAISED_SKIN_HEIGHT",
      "RAISED_SKIN_MODEL",
      "RC_BANDIT_MODEL",
      "RC_BANDIT_RADIUS",
      "REAR_WHEEL_FLAG",
      "REFLECTION_LEAN",
      "REFLECTION_LIMIT_SQUARED",
      "REFLECTION_SPAN",
      "REPLACED_OBJECT_MODELS",
      "REPLACED_VEHICLE_MODELS",
      "RHINO_MODEL",
      "RHINO_ROAD_WHEELS",
      "SKIN_DISTANCE",
      "SKIN_GROUND_LIGHT",
      "SKIN_HEIGHT",
      "SKIN_LIMIT_SQUARED",
      "STILL_FRAMES",
      "SUN_DIRECTION",
      "SUN_LEVEL",
      "SUPPORT_FORCE",
      "SWINGING_CHASSIS_FLAG",
      "TURNED_PARTS_BY_KIND",
      "TURNED_PARTS_BY_MODEL",
      "TURNING_FRAMES",
      "VAN_FLAG",
      "VEHICLE_DICTIONARY",
      "VEHICLE_LAYOUTS",
      "VEHICLE_MARGIN",
      "VIEW_WINDOW",
      "WEAPON_RADIUS",
      "WHEEL_ARMS",
      "WHEEL_WIDTHS",
      "WINDSCREEN_KEY",
      "buildObjectParts",
      "buildScene",
      "buildSkinParts",
      "buildVehicleParts",
      "clipTriangle",
      "collectPreviews",
      "createTarget",
      "drawTriangle",
      "findFrame",
      "findFramePlace",
      "findModelTexture",
      "findPaint",
      "findStance",
      "findVehicleRadius",
      "findWheelHeight",
      "findWheelShare",
      "hasTextureAlpha",
      "invertMatrix",
      "lightVertex",
      "listMissingTextures",
      "listPreviewFiles",
      "listRoadWheels",
      "listVehicleColors",
      "measureLight",
      "multiplyMatrices",
      "placeObject",
      "placeSkin",
      "placeVehicle",
      "poseSkin",
      "readVehicleBounds",
      "reflectVertex",
      "renderPreview",
      "renderScene",
      "resolvePreview",
      "sampleTexture",
      "sampleTrack",
      "shineVertex",
      "toClipPoint",
      "toFrameKey",
      "toFrameMatrices",
      "toLights",
      "toModelTable",
      "toModelTexture",
      "toModelTextures",
      "toNameKey",
      "toPicture",
      "toPicturePoint",
      "toPlacement",
      "toQuaternionMatrix",
      "toReflection",
      "toRotationMatrix",
      "toScaleMatrix",
      "toSceneMaterial",
      "toScenePart",
      "toTranslationMatrix",
      "toVehicleMaterial",
      "toWheelMatrix",
      "transformPoint",
      "transformVector",
      "usesTextureLevels",
    ]);
  });

  it("should export its types", () => {
    expectType<IAnimationKey>();
    expectType<IAnimationTrack>();
    expectType<IAxlePart>();
    expectType<IBonePose>();
    expectType<IClipPoint>();
    expectType<IDrawState>();
    expectType<IGameState>();
    expectType<ILightColor>();
    expectType<ILights>();
    expectType<IModelTable>();
    expectType<IModelTexture>();
    expectType<IPicturePoint>();
    expectType<IPosedSkin>();
    expectType<IPreviewFiles>();
    expectType<IPreviewIssue>();
    expectType<IPreviewSource>();
    expectType<IPreviewSubject>();
    expectType<IQuaternion>();
    expectType<IRenderedPreview>();
    expectType<IScene>();
    expectType<ISceneHighlight>();
    expectType<ISceneMaterial>();
    expectType<IScenePart>();
    expectType<ISceneParts>();
    expectType<ISceneReflection>();
    expectType<ISun>();
    expectType<ITarget>();
    expectType<ITurnedPart>();
    expectType<IVehicleHandling>();
    expectType<IVehicleLayout>();
    expectType<IVertex>();
    expectType<IWheelArm>();
    expectType<TAxis>();
    expectType<TPartFlag>();
    expectType<TPreviewKind>();
    expectType<TPreviewProblem>();
    expectType<TReflection>();
    expectType<TSuspension>();
  });

  it("should take a TextDraw with the preview font from its model number to the picture a paint stretches over its rectangle", () => {
    // A script shows a red panel as a model preview, 64 units wide and tall, tinted by an opaque white, on a green background.
    const textdraws = [createTextDraw({ id: "panel", name: "gPanel", font: EFont.PREVIEW, position: { x: 100, y: 100 }, textSize: { x: 64, y: 64 }, color: 0xFFFFFFFF, backgroundColor: 0x00FF00FF, preview: { model: 1337, zoom: 20 } })];
    const list = buildDisplayList(textdraws, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const [command] = list.commands.filter(candidate => candidate.kind === ECommandKind.PREVIEW);

    invariant(isDefined(command), "the screen has a model preview");

    // What the definition files say of the number, and what the preview needs to be read.
    const table = preview.toModelTable([{ models: [buildObject(1337, "panel", "panels"), buildSkin(7)], parents: [{ name: "panels", parentName: "generic" }], problems: [] }]);
    const subject = preview.resolvePreview(command.preview.model, table);

    expect(preview.listPreviewFiles(subject, table)).toEqual({ modelName: "panel", dictionaryNames: ["panels", "GENERIC"] });

    // The model file, read: a square of one unit a side that its material tints red.
    const panel = buildSquare(0.5, { flags: EGeometryFlag.LIGHT | EGeometryFlag.MODULATE, materials: [buildMaterial({ color: { red: 255, green: 0, blue: 0, alpha: 255 } })] });
    const source = buildSource(buildClump([buildFrame("panel")], [panel]));
    const rendered = preview.renderPreview(command, subject, source);

    expect(rendered.name).toBe("panel");
    expect(rendered.issues).toEqual([]);

    // The painting of the display list finds the picture under the id of the TextDraw.
    const textures: ITextures = { ...EMPTY_TEXTURES, previews: preview.collectPreviews([rendered]) };
    const [, surface] = createSurface(640, 448);

    invariant(isDefined(surface), "the surface is made");

    const [error, painting] = paintDisplayList(surface, list, textures);
    const read = (x: number, y: number): Array<number> => [...painting?.surface.pixels.subarray((y * 640 + x) * 4, (y * 640 + x) * 4 + 4) ?? []];

    expect(error).toBeNull();
    expect(painting?.skipped).toEqual([]);

    // The rectangle runs from (100, 100) to (164, 164). The panel stands 2 units away with no collision data, where the picture
    // is 2 units wide: it fills the middle half of the rectangle, red on the green the picture was cleared to.
    expect(read(132, 132)).toEqual([255, 0, 0, 255]);
    expect(read(104, 104)).toEqual([0, 255, 0, 255]);
    expect(read(160, 160)).toEqual([0, 255, 0, 255]);
    expect(read(90, 90)).toEqual([0, 0, 0, 0]);
  });

  it("should leave a preview the client never renders to the painting, which skips it", () => {
    const textdraws = [createTextDraw({ id: "nothing", name: "gNothing", font: EFont.PREVIEW, textSize: { x: 64, y: 64 }, preview: { model: 612 } })];
    const list = buildDisplayList(textdraws, APPROXIMATE_FONT_DATA, { width: 640, height: 448 });
    const [command] = list.commands.filter(candidate => candidate.kind === ECommandKind.PREVIEW);

    invariant(isDefined(command), "the screen has a model preview");

    const table = preview.toModelTable([]);
    const rendered = preview.renderPreview(command, preview.resolvePreview(command.preview.model, table), null);
    const [, surface] = createSurface(640, 448);

    invariant(isDefined(surface), "the surface is made");

    const [, painting] = paintDisplayList(surface, list, { ...EMPTY_TEXTURES, previews: preview.collectPreviews([rendered]) });

    expect(rendered.picture).toBeNull();
    expect(painting?.skipped).toHaveLength(1);
  });

  it("should change nothing of what it is given", () => {
    const table = freeze(preview.toModelTable([{ models: [buildObject(1337)], parents: [], problems: [] }]));
    const panel = buildSquare(0.5);
    const source = freeze(buildSource(buildClump([buildFrame("panel")], [panel])));
    const before = [...panel.positions];
    const command = freeze({ kind: ECommandKind.PREVIEW, textdrawId: "panel", rectangle: { left: 0, top: 0, right: 1, bottom: 1 }, preview: { model: 1337, rotation: { x: 10, y: 20, z: 30 }, zoom: 1, vehicleColors: [-1, -1] as const }, backgroundColor: 0, color: 0 });

    expect(() => preview.renderPreview(command, preview.resolvePreview(1337, table), source, freeze(preview.DEFAULT_GAME_STATE))).not.toThrow();
    expect([...panel.positions]).toEqual(before);
  });
});
