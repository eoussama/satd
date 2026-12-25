import { createTextDraw } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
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
