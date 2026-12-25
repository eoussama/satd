import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { toggleHiddenCommand } from "./toggle-hidden.command.ts";



describe("the hide command", () => {
  beforeEach(() => {
    for (const id of ["a", "b"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should be available while something is selected", () => {
    expect(toggleHiddenCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(toggleHiddenCommand.isAvailable()).toBe(true);
  });

  it("should have the selected TextDraws hidden in the editor, and be on once they all are", () => {
    useDocumentStore.getState().select(["a", "b"]);

    expect(toggleHiddenCommand.isActive?.()).toBe(false);

    toggleHiddenCommand.run();

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "b"]);
    expect(toggleHiddenCommand.isActive?.()).toBe(true);
  });

  it("should undo that when they all are already", () => {
    useDocumentStore.getState().select(["a", "b"]);
    toggleHiddenCommand.run();
    toggleHiddenCommand.run();

    expect(useDocumentStore.getState().hidden.size).toBe(0);
  });

  it("should take them all the same way when only some are", () => {
    useDocumentStore.getState().setHidden(["a"], true);
    useDocumentStore.getState().select(["a", "b"]);

    expect(toggleHiddenCommand.isActive?.()).toBe(false);

    toggleHiddenCommand.run();

    expect([...useDocumentStore.getState().hidden]).toEqual(["a", "b"]);
  });

  it("should not be on while nothing is selected", () => {
    useDocumentStore.getState().setHidden(["a"], true);

    expect(toggleHiddenCommand.isActive?.()).toBe(false);
  });

  it("should be no step of the history", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["a"]);
    toggleHiddenCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
