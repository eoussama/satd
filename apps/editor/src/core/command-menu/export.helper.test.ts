import type { IMenuItem, TMenuControl } from "../types/menu.type.ts";

import { invariant } from "@eoussama/core";
import { EFloatStyle, EPawnTarget, EVariableShape } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { useExportStore } from "../../state/export.state.ts";
import { useScriptStore } from "../../state/script.state.ts";
import { fillDocument } from "../../test/menu.ts";
import { DEFAULT_PAWN_SETTINGS } from "../consts/export.const.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EReach } from "../enums/reach.enum.ts";
import { readTypedValue, toControlItem } from "./control.helper.ts";
import { AREA_CONTROL, PAWN_CONTROLS, PICTURE_CONTROLS, REACH_CONTROL, toResetOptionsItem } from "./export.helper.ts";



/**
 * @description
 * Set an option to what is typed after its name
 *
 * @param control - What sets the option
 * @param text - What is typed
 * @returns The row that set it
 */
function set(control: TMenuControl, text: string): IMenuItem {
  const [item] = readTypedValue(control, text);

  invariant(item, `${text} is no value of ${control.title}`);
  item.run?.();

  return item;
}

describe("the options of the exports in the command menu", () => {
  it("should be set as the dialog sets them", () => {
    set(PAWN_CONTROLS.target, "samp");
    set(PAWN_CONTROLS.floatStyle, "fixed");
    set(PAWN_CONTROLS.decimals, "4");
    set(PAWN_CONTROLS.functions, "on");
    set(PAWN_CONTROLS.functionName, "Speedo");
    set(PAWN_CONTROLS.indent, "tab");

    expect(useExportStore.getState().settings.pawn).toMatchObject({ target: EPawnTarget.SAMP, floatStyle: EFloatStyle.FIXED, decimals: 4, functions: true, functionName: "Speedo", indent: "\t" });
  });

  it("should say what each is by what it is called", () => {
    expect(toControlItem(PAWN_CONTROLS.target).value).toBe("open.mp");
    expect(toControlItem(PAWN_CONTROLS.indent).value).toBe("Tab");
    expect(toControlItem(PICTURE_CONTROLS.scale).value).toBe("1920 × 1080");
  });

  it("should say what it takes for one that does nothing with the others as they are", () => {
    expect(toControlItem(PAWN_CONTROLS.globalArray).problem).toBe("The variables are not arrays");
    expect(toControlItem(PAWN_CONTROLS.decimals).problem).toBe("The numbers have no fixed count of decimals");
    expect(toControlItem(PAWN_CONTROLS.unknownDefaults).problem).toBe("Only code for SA-MP has it");
    expect(toControlItem(PAWN_CONTROLS.longNames).problem).toBeNull();
    expect(toControlItem(PAWN_CONTROLS.keepsSetters).problem).toBe("No TextDraw was imported from code");

    useExportStore.getState().setPawn({ variables: EVariableShape.ARRAY });

    expect(toControlItem(PAWN_CONTROLS.globalArray).problem).toBeNull();
  });

  it("should offer the names of a script once a TextDraw is of one, and say what it takes until then", () => {
    const { variables } = PAWN_CONTROLS;

    invariant(variables.kind === EMenuControl.CHOICE, "The variables are no choice");

    useExportStore.getState().setPawn({ variables: EVariableShape.SCRIPT });

    expect(variables.options().map(({ label }) => label)).toEqual(["Named", "Arrays"]);
    expect(variables.others?.()).toMatchObject([{ title: "As in the script", problem: "No TextDraw was imported from code" }]);
    expect(toControlItem(variables).value).toBe("Named");
    expect(toResetOptionsItem().problem).toBe("They are as they come");

    fillDocument({ id: "Speedo" });
    useExportStore.getState().remember({ Speedo: { setters: [], arguments: {}, home: { handle: "td", player: null, setter: null, players: [], declaration: null, turn: 0, isCopy: false, array: null } } });

    expect(toControlItem(variables).value).toBe("As in the script");
    expect(toResetOptionsItem().problem).toBe("They are as they come");
    expect(variables.others?.()).toEqual([]);
    set(variables, "arrays");

    expect(useExportStore.getState().settings.pawn.variables).toBe(EVariableShape.ARRAY);

    set(variables, "as in the script");

    expect(useExportStore.getState().settings.pawn.variables).toBe(EVariableShape.SCRIPT);
  });

  it("should set the size of the picture and what lies behind it", () => {
    set(PICTURE_CONTROLS.scale, "1280x896");
    set(PICTURE_CONTROLS.background, "off");

    expect(useExportStore.getState().settings.picture).toEqual({ scale: 2, background: false, hud: false });

    set(PICTURE_CONTROLS.scale, "4");

    expect(useExportStore.getState().settings.picture.scale).toBe(4);
  });

  it("should have the code and the picture be of what is selected alone, once something is", () => {
    expect(toControlItem(REACH_CONTROL).problem).toBe("Nothing is selected");
    expect(toControlItem(AREA_CONTROL).problem).toBe("Nothing is selected");

    fillDocument({ id: "Speedo" });
    set(REACH_CONTROL, "on");
    set(AREA_CONTROL, "selection");

    expect(useScriptStore.getState().reach).toBe(EReach.SELECTED);
    expect(useExportStore.getState().area).toBe(EReach.SELECTED);
  });

  it("should put the options back as they come, and leave the server", () => {
    expect(toResetOptionsItem().problem).toBe("They are as they come");

    set(PAWN_CONTROLS.target, "samp");

    expect(toResetOptionsItem().problem).toBe("They are as they come");

    set(PAWN_CONTROLS.functions, "on");
    toResetOptionsItem().run?.();

    expect(useExportStore.getState().settings.pawn).toEqual({ ...DEFAULT_PAWN_SETTINGS, target: EPawnTarget.SAMP });
  });
});
