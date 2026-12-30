import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EHalf } from "../enums/half.enum.ts";
import { ELayersTab } from "../enums/layers-tab.enum.ts";
import { isHalfShown, toggleHalf } from "../panel/half.helper.ts";
import { renameCommand } from "./rename.command.ts";



describe("the rename command", () => {
  beforeEach(() => {
    for (const id of ["a", "b"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should be available while one TextDraw is selected, and not for none or several", () => {
    expect(renameCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(renameCommand.isAvailable()).toBe(true);

    useDocumentStore.getState().select(["a", "b"]);

    expect(renameCommand.isAvailable()).toBe(false);
  });

  it("should turn the name of the selected TextDraw into a field", () => {
    useDocumentStore.getState().select(["b"]);
    renameCommand.run();

    expect(useLayersStore.getState().renaming).toBe("b");
  });

  it("should open the layers and show their list, where the field is", () => {
    toggleHalf(EHalf.LAYERS);
    useLayersStore.getState().showTab(ELayersTab.ISSUES);
    useDocumentStore.getState().select(["a"]);
    renameCommand.run();

    expect(isHalfShown(EHalf.LAYERS)).toBe(true);
    expect(useLayersStore.getState().tab).toBe(ELayersTab.LAYERS);
  });

  it("should leave open layers open", () => {
    useDocumentStore.getState().select(["a"]);
    renameCommand.run();

    expect(isHalfShown(EHalf.LAYERS)).toBe(true);
  });

  it("should change nothing of the document", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["a"]);
    renameCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
