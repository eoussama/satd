import { createTextDraw } from "@satd/model";
import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { layGuides } from "../../test/guides.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { deselectCommand } from "./deselect.command.ts";



describe("the deselect command", () => {
  it("should not be available when nothing is selected", () => {
    expect(deselectCommand.isAvailable()).toBe(false);
  });

  it("should be available when something is selected, and select nothing", () => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
    useDocumentStore.getState().select(["a"]);

    expect(deselectCommand.isAvailable()).toBe(true);

    deselectCommand.run();

    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(deselectCommand.isAvailable()).toBe(false);
  });

  it("should put a tool down that is taken up to draw, and select nothing only the next time", () => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })), null, ["a"]);
    useToolStore.getState().take(ETextDrawKind.BOX);
    deselectCommand.run();

    expect(useToolStore.getState().tool).toBeNull();
    expect(useDocumentStore.getState().selection).toEqual(["a"]);

    deselectCommand.run();

    expect(useDocumentStore.getState().selection).toEqual([]);

    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(deselectCommand.isAvailable()).toBe(true);
  });

  it("should put any other tool down as well", () => {
    useToolStore.getState().take(EStageTool.ZOOM);

    expect(deselectCommand.isAvailable()).toBe(true);

    deselectCommand.run();

    expect(useToolStore.getState().tool).toBeNull();
  });

  it("should let go of the guide that is selected", () => {
    layGuides([EAxis.X, 320]);
    useGuideStore.getState().select("x320");

    expect(deselectCommand.isAvailable()).toBe(true);

    deselectCommand.run();

    expect(useGuideStore.getState().selected).toBeNull();
    expect(deselectCommand.isAvailable()).toBe(false);
  });

  it("should leave the document as it is", () => {
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
    useDocumentStore.getState().select(["a"]);

    const { history } = useDocumentStore.getState();

    deselectCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });

  it("should leave Escape to a field or a menu that has it", () => {
    expect(deselectCommand.whileTyping).toBe(false);
  });
});
