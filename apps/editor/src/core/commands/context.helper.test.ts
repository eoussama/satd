import { beforeEach, describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { editNest } from "../../test/groups.ts";
import { EShortcutContext } from "../enums/shortcut-context.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { readContexts } from "./context.helper.ts";



const { GROUPS, INSIDE } = EShortcutContext;

describe("what a shortcut can go by", () => {
  beforeEach(() => {
    editNest("a", { Card: ["b", { Buttons: ["c"] }] });
  });

  it("should be that a group is selected, whatever is selected beside it", () => {
    selectUnits([toGroupUnit("Card")]);

    expect(readContexts()).toEqual([GROUPS]);

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]);

    expect(readContexts()).toEqual([GROUPS]);
  });

  it("should be that something in a group is", () => {
    selectUnits([toTextDrawUnit("b")]);

    expect(readContexts()).toEqual([INSIDE]);

    selectUnits([toGroupUnit("Buttons")]);

    expect(readContexts()).toEqual([GROUPS, INSIDE]);
  });

  it("should be that a group is selected while a tool is taken up that draws nothing, which leaves Enter to it, and not that it is in one, since Escape is for the tool", () => {
    selectUnits([toGroupUnit("Buttons")]);
    useToolStore.getState().take(EStageTool.ZOOM);

    expect(readContexts()).toEqual([GROUPS]);
  });

  it("should be nothing where nothing is selected, and while a tool has the keys", () => {
    selectUnits([]);

    expect(readContexts()).toEqual([]);

    selectUnits([toTextDrawUnit("b")]);
    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(readContexts()).toEqual([]);
  });
});
