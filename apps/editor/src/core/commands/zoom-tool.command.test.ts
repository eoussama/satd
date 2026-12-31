import { describe, expect, it } from "vitest";

import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { zoomToolCommand } from "./zoom-tool.command.ts";



describe("the zoom tool command", () => {
  it("should take the tool up in place of the hand and of any other tool, and put it down again", () => {
    useViewStore.getState().toggleHand();
    zoomToolCommand.run();

    expect([useToolStore.getState().tool, useViewStore.getState().hand]).toEqual([EStageTool.ZOOM, false]);

    zoomToolCommand.run();

    expect(useToolStore.getState().tool).toBeNull();

    useToolStore.getState().take(ETextDrawKind.BOX);
    zoomToolCommand.run();

    expect(useToolStore.getState().tool).toBe(EStageTool.ZOOM);
  });

  it("should leave its letter to a field, and not flicker while it is held", () => {
    expect(zoomToolCommand.shortcuts).toEqual(["z"]);
    expect(zoomToolCommand.whileTyping).toBe(false);
    expect(zoomToolCommand.repeats).toBe(false);
  });
});
