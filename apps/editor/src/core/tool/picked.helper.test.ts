import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";
import { useCustomStore } from "../../state/custom.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { createCustom } from "../../test/custom.ts";
import { addNewTextDraw } from "../commands/create.helper.ts";
import { KINDS } from "../consts/kind.const.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { dressPicked, hasPicker, readPicked } from "./picked.helper.ts";



const TEXTDRAW = createTextDraw({ id: "a", name: "A", preview: { model: 411, vehicleColors: [3, 1] } });

describe("what is picked for a tool before it draws", () => {
  it("should be what a sprite and a model preview show, and nothing of the other kinds", () => {
    expect(Object.values(ETextDrawKind).filter(hasPicker)).toEqual([ETextDrawKind.SPRITE, ETextDrawKind.PREVIEW]);
  });

  it("should be nothing until something was picked, which leaves one of the kind as it starts", () => {
    expect(readPicked()).toEqual({ sprite: null, preview: null });
    expect(dressPicked(ETextDrawKind.SPRITE)(TEXTDRAW)).toBe(TEXTDRAW);

    addNewTextDraw(ETextDrawKind.SPRITE);
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.text).toBe(KINDS[ETextDrawKind.SPRITE].init.text);
  });

  it("should dress what is drawn from then on, each kind with its own", () => {
    useToolStore.getState().pick({ sprite: "LD_BEAT:cross" });
    useToolStore.getState().pick({ preview: 560 });

    expect(dressPicked(ETextDrawKind.SPRITE)(TEXTDRAW).text).toBe("LD_BEAT:cross");
    expect(dressPicked(ETextDrawKind.PREVIEW)(TEXTDRAW).preview).toMatchObject({ model: 560, vehicleColors: [3, 1] });
    expect(dressPicked(ETextDrawKind.BOX)(TEXTDRAW)).toBe(TEXTDRAW);
  });

  it("should leave out the colors of a vehicle for a model that is none", () => {
    useToolStore.getState().pick({ preview: 280 });

    expect(dressPicked(ETextDrawKind.PREVIEW)(TEXTDRAW).preview.vehicleColors).toEqual([-1, -1]);
  });

  it("should not be a custom model, nor a texture of one, where the project does not have it", () => {
    const custom = createCustom(-1000);

    useCustomStore.setState({ customs: [custom] });
    useToolStore.getState().pick({ sprite: "mdl-1000:panel", preview: -1000 });
    expect(readPicked()).toEqual({ sprite: "mdl-1000:panel", preview: -1000 });

    useCustomStore.setState({ customs: [] });
    expect(readPicked()).toEqual({ sprite: null, preview: null });
  });
});
