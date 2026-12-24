import { EScope } from "@satd/model";
import { describe, expect, it } from "vitest";

import { PAWN_NATIVES, SETTER_NAMES, SETTER_ORDER, SETTER_PARAMETERS } from "../../src/consts/native.const.ts";
import { EPawnArgument } from "../../src/enums/argument.enum.ts";
import { EPawnCall } from "../../src/enums/call.enum.ts";
import { EPawnProperty } from "../../src/enums/property.enum.ts";
import { EPawnTarget } from "../../src/enums/target.enum.ts";
import { EPawnType } from "../../src/enums/type.enum.ts";



/**
 * @description
 * The functions of SA-MP 0.3.7's includes that change a TextDraw or show it, as a_samp.inc and a_players.inc
 * declare them
 */
const SAMP_NAMES = [
  "TextDrawCreate",
  "TextDrawDestroy",
  "TextDrawLetterSize",
  "TextDrawTextSize",
  "TextDrawAlignment",
  "TextDrawColor",
  "TextDrawUseBox",
  "TextDrawBoxColor",
  "TextDrawSetShadow",
  "TextDrawSetOutline",
  "TextDrawBackgroundColor",
  "TextDrawFont",
  "TextDrawSetProportional",
  "TextDrawSetSelectable",
  "TextDrawShowForPlayer",
  "TextDrawHideForPlayer",
  "TextDrawShowForAll",
  "TextDrawHideForAll",
  "TextDrawSetString",
  "TextDrawSetPreviewModel",
  "TextDrawSetPreviewRot",
  "TextDrawSetPreviewVehCol",
  "CreatePlayerTextDraw",
  "PlayerTextDrawDestroy",
  "PlayerTextDrawLetterSize",
  "PlayerTextDrawTextSize",
  "PlayerTextDrawAlignment",
  "PlayerTextDrawColor",
  "PlayerTextDrawUseBox",
  "PlayerTextDrawBoxColor",
  "PlayerTextDrawSetShadow",
  "PlayerTextDrawSetOutline",
  "PlayerTextDrawBackgroundColor",
  "PlayerTextDrawFont",
  "PlayerTextDrawSetProportional",
  "PlayerTextDrawSetSelectable",
  "PlayerTextDrawShow",
  "PlayerTextDrawHide",
  "PlayerTextDrawSetString",
  "PlayerTextDrawSetPreviewModel",
  "PlayerTextDrawSetPreviewRot",
  "PlayerTextDrawSetPreviewVehCol",
];

/**
 * @description
 * The names open.mp's standard library adds to them: its preferred spellings, the long names, and the two
 * functions that move a TextDraw
 */
const OPEN_MP_NAMES = [
  "TextDrawColour",
  "TextDrawBoxColour",
  "TextDrawBackgroundColour",
  "TextDrawSetPreviewVehicleColours",
  "TextDrawSetPreviewVehicleColors",
  "TextDrawSetPos",
  "PlayerTextDrawColour",
  "PlayerTextDrawBoxColour",
  "PlayerTextDrawBackgroundColour",
  "PlayerTextDrawSetPreviewVehicleColours",
  "PlayerTextDrawSetPreviewVehicleColors",
  "PlayerTextDrawSetPos",
];

/**
 * @description
 * The streamer plugin's own natives, with the seven per-player names that do not follow the others
 */
const STREAMER_NAMES = [
  "CreateDynamicTextDraw",
  "DestroyDynamicTextDraw",
  "DynamicTextDrawLetterSize",
  "DynamicTextDrawTextSize",
  "DynamicTextDrawAlignment",
  "DynamicTextDrawColour",
  "DynamicTextDrawUseBox",
  "DynamicTextDrawBoxColour",
  "DynamicTextDrawSetShadow",
  "DynamicTextDrawSetOutline",
  "DynamicTextDrawBackgroundColour",
  "DynamicTextDrawFont",
  "DynamicTextDrawSetProportional",
  "DynamicTextDrawSetSelectable",
  "DynamicTextDrawShowForPlayer",
  "DynamicTextDrawHideForPlayer",
  "DynamicTextDrawShowForAll",
  "DynamicTextDrawHideForAll",
  "DynamicTextDrawSetString",
  "DynamicTextDrawSetPreviewModel",
  "DynamicTextDrawSetPreviewRot",
  "DynamicTextDrawSetPreviewVehCol",
  "DynamicTextDrawSetPos",
  "CreateDynamicPlayerTextDraw",
  "DestroyDynamicPlayerTextDraw",
  "DynamicPlayerTextDrawLetterSize",
  "DynamicPlayerTextDrawTextSize",
  "DynamicPlayerTextDrawAlignment",
  "DynamicPlayerTextDrawColour",
  "DynamicPlayerTextDrawUseBox",
  "DynamicPlayerTextDrawBoxColor",
  "DynamicPlayerTextDrawSetShadow",
  "DynamicPlayerTextDrawSetOutline",
  "DynamicPlayerTextDrawBGColour",
  "DynamicPlayerTextDrawFont",
  "DynPlayerTextSetProportional",
  "DynamicPlayerTextDrawSelectable",
  "DynamicPlayerTextDrawShow",
  "DynamicPlayerTextDrawHide",
  "DynamicPlayerTextDrawSetString",
  "DynamicPlayerTextDrawSetPrevMdl",
  "DynamicPlayerTextDrawSetPrevRot",
  "DynamicPlayerTextDrawPrevVehCol",
  "DynamicPlayerTextDrawSetPos",
];

describe("the TextDraw functions", () => {
  it("should be the functions of both servers and of the streamer plugin, and no other", () => {
    expect(Object.keys(PAWN_NATIVES).sort()).toEqual([...SAMP_NAMES, ...OPEN_MP_NAMES, ...STREAMER_NAMES].sort());
  });

  it("should leave out the functions that only read a TextDraw", () => {
    expect(Object.keys(PAWN_NATIVES).filter(name => /Get|IsValid|Visible|IsBox|IsProportional|IsSelectable/.test(name))).toEqual([]);
  });

  it("should tell a per-player function from a global one", () => {
    for (const [name, native] of Object.entries(PAWN_NATIVES)) {
      expect(native.scope, name).toBe(/Player(?:Text|$)/.test(name.replace(/For(?:Player|All)$/, "")) ? EScope.PLAYER : EScope.GLOBAL);
    }
  });

  it("should find the handle first in a global function, and after the player in a per-player one", () => {
    expect(PAWN_NATIVES.TextDrawFont).toMatchObject({ handle: 0, first: 1 });
    expect(PAWN_NATIVES.PlayerTextDrawFont).toMatchObject({ handle: 1, first: 2 });
    expect(PAWN_NATIVES.TextDrawShowForAll).toMatchObject({ handle: 0, first: 1 });
    expect(PAWN_NATIVES.PlayerTextDrawShow).toMatchObject({ handle: 1, first: 2 });
  });

  it("should find the handle after the player in the global functions that show to a player or hide from one", () => {
    for (const name of ["TextDrawShowForPlayer", "TextDrawHideForPlayer", "DynamicTextDrawShowForPlayer", "DynamicTextDrawHideForPlayer"]) {
      expect(PAWN_NATIVES[name]).toMatchObject({ scope: EScope.GLOBAL, handle: 1, first: 2, parameters: [] });
    }
  });

  it("should have no handle among the arguments of a function that creates", () => {
    expect(PAWN_NATIVES.TextDrawCreate).toMatchObject({ call: EPawnCall.CREATE, handle: null, first: 0 });
    expect(PAWN_NATIVES.CreatePlayerTextDraw).toMatchObject({ call: EPawnCall.CREATE, handle: null, first: 1 });
    expect(PAWN_NATIVES.CreateDynamicPlayerTextDraw).toMatchObject({ call: EPawnCall.CREATE, handle: null, first: 1 });
  });

  it("should create from a position and a text", () => {
    expect(PAWN_NATIVES.TextDrawCreate?.parameters.map(parameter => [parameter.argument, parameter.type])).toEqual([
      [EPawnArgument.X, EPawnType.FLOAT],
      [EPawnArgument.Y, EPawnType.FLOAT],
      [EPawnArgument.TEXT, EPawnType.STRING],
    ]);
  });

  it("should tell what each function does", () => {
    const count = (call: string): number => Object.values(PAWN_NATIVES).filter(native => native.call === call).length;

    expect(count(EPawnCall.CREATE)).toBe(4);
    expect(count(EPawnCall.STRING)).toBe(4);
    expect(count(EPawnCall.POSITION)).toBe(4);
    expect(count(EPawnCall.SHOW)).toBe(6);
    expect(count(EPawnCall.HIDE)).toBe(6);
    expect(count(EPawnCall.DESTROY)).toBe(4);
    expect(count(EPawnCall.SETTER)).toBe(70);
  });

  it("should name a property for a setter and for nothing else", () => {
    for (const [name, native] of Object.entries(PAWN_NATIVES)) {
      expect(native.property !== null, name).toBe(native.call === EPawnCall.SETTER);
    }
  });

  it("should take the same parameters under every name of a setter", () => {
    expect(PAWN_NATIVES.TextDrawColour).toEqual(PAWN_NATIVES.TextDrawColor);
    expect(PAWN_NATIVES.PlayerTextDrawSetPreviewVehicleColours).toEqual(PAWN_NATIVES.PlayerTextDrawSetPreviewVehCol);
    expect(PAWN_NATIVES.DynamicPlayerTextDrawBGColour?.parameters).toEqual(PAWN_NATIVES.TextDrawBackgroundColor?.parameters);
  });

  it("should skip the file name and the line number the streamer plugin's natives end with", () => {
    for (const name of STREAMER_NAMES) {
      expect(PAWN_NATIVES[name]?.extras, name).toBe(/^Create|SetString$/.test(name) ? 0 : 2);
    }

    for (const name of [...SAMP_NAMES, ...OPEN_MP_NAMES]) {
      expect(PAWN_NATIVES[name]?.extras, name).toBe(0);
    }
  });

  it("should give the zoom of a model preview the 1.0 the includes declare, and nothing else a value", () => {
    const parameters = Object.values(PAWN_NATIVES).flatMap(native => native.parameters);

    for (const parameter of parameters) {
      expect(parameter.fallback, parameter.argument).toBe(parameter.argument === EPawnArgument.PREVIEW_ZOOM ? 1 : null);
    }
  });

  it("should know a parameter by the names of both includes", () => {
    expect(PAWN_NATIVES.TextDrawLetterSize?.parameters.map(parameter => parameter.names)).toEqual([["x", "width"], ["y", "height"]]);
    expect(PAWN_NATIVES.PlayerTextDrawUseBox?.parameters[0]?.names).toEqual(["use", "enableBox", "boxEnabled"]);
    expect(PAWN_NATIVES.TextDrawSetPreviewRot?.parameters[3]?.names).toEqual(["fZoom", "zoom"]);
  });
});

describe("the order of the setters", () => {
  it("should be the one scripts and most editors write", () => {
    expect(SETTER_ORDER).toEqual([
      EPawnProperty.LETTER_SIZE,
      EPawnProperty.TEXT_SIZE,
      EPawnProperty.ALIGNMENT,
      EPawnProperty.COLOR,
      EPawnProperty.USE_BOX,
      EPawnProperty.BOX_COLOR,
      EPawnProperty.SHADOW,
      EPawnProperty.OUTLINE,
      EPawnProperty.BACKGROUND_COLOR,
      EPawnProperty.FONT,
      EPawnProperty.PROPORTIONAL,
      EPawnProperty.SELECTABLE,
      EPawnProperty.PREVIEW_MODEL,
      EPawnProperty.PREVIEW_ROTATION,
      EPawnProperty.PREVIEW_VEHICLE_COLORS,
    ]);
  });

  it("should hold every property once", () => {
    expect([...SETTER_ORDER].sort()).toEqual(Object.values(EPawnProperty).sort());
  });
});

describe("the parameters of the setters", () => {
  it("should give every argument but the position and the text to one setter", () => {
    const given = Object.values(SETTER_PARAMETERS).flatMap(parameters => parameters.map(parameter => parameter.argument));
    const created: Array<string> = [EPawnArgument.X, EPawnArgument.Y, EPawnArgument.TEXT];

    expect(given.sort()).toEqual(Object.values(EPawnArgument).filter(argument => !created.includes(argument)).sort());
  });

  it("should be the parameters of the function that sets the property", () => {
    for (const property of SETTER_ORDER) {
      expect(PAWN_NATIVES[`TextDraw${SETTER_NAMES[EPawnTarget.SAMP][property]}`]?.parameters).toBe(SETTER_PARAMETERS[property]);
    }
  });
});

describe("the names of the setters", () => {
  it("should be functions SA-MP's includes have, in both scopes", () => {
    for (const end of Object.values(SETTER_NAMES[EPawnTarget.SAMP])) {
      expect(SAMP_NAMES).toContain(`TextDraw${end}`);
      expect(SAMP_NAMES).toContain(`PlayerTextDraw${end}`);
    }
  });

  it("should fit SA-MP's names in the 31 characters its compiler keeps", () => {
    for (const end of Object.values(SETTER_NAMES[EPawnTarget.SAMP])) {
      expect(`PlayerTextDraw${end}`.length).toBeLessThanOrEqual(31);
    }
  });

  it("should use the spellings open.mp's standard library prefers", () => {
    expect(SETTER_NAMES[EPawnTarget.OPEN_MP]).toMatchObject({
      [EPawnProperty.COLOR]: "Colour",
      [EPawnProperty.BOX_COLOR]: "BoxColour",
      [EPawnProperty.BACKGROUND_COLOR]: "BackgroundColour",
      [EPawnProperty.PREVIEW_VEHICLE_COLORS]: "SetPreviewVehicleColours",
    });
  });

  it("should differ between the two servers in those four names only", () => {
    const differing = SETTER_ORDER.filter(property => SETTER_NAMES[EPawnTarget.SAMP][property] !== SETTER_NAMES[EPawnTarget.OPEN_MP][property]);

    expect(differing).toEqual([EPawnProperty.COLOR, EPawnProperty.BOX_COLOR, EPawnProperty.BACKGROUND_COLOR, EPawnProperty.PREVIEW_VEHICLE_COLORS]);
  });

  it("should set the same property under the name of either server", () => {
    for (const property of SETTER_ORDER) {
      for (const target of Object.values(EPawnTarget)) {
        expect(PAWN_NATIVES[`TextDraw${SETTER_NAMES[target][property]}`]).toMatchObject({ property, scope: EScope.GLOBAL });
        expect(PAWN_NATIVES[`PlayerTextDraw${SETTER_NAMES[target][property]}`]).toMatchObject({ property, scope: EScope.PLAYER });
      }
    }
  });
});
