import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { toggleLockedCommand } from "./toggle-locked.command.ts";



describe("the lock command", () => {
  beforeEach(() => {
    for (const id of ["a", "b"]) {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id })));
    }
  });

  it("should be available while something is selected", () => {
    expect(toggleLockedCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a"]);

    expect(toggleLockedCommand.isAvailable()).toBe(true);
  });

  it("should have the selected TextDraws locked in the editor, and be on once they all are", () => {
    useDocumentStore.getState().select(["a", "b"]);

    expect(toggleLockedCommand.isActive?.()).toBe(false);

    toggleLockedCommand.run();

    expect([...useDocumentStore.getState().locked]).toEqual(["a", "b"]);
    expect(toggleLockedCommand.isActive?.()).toBe(true);
  });

  it("should undo that when they all are already", () => {
    useDocumentStore.getState().select(["a", "b"]);
    toggleLockedCommand.run();
    toggleLockedCommand.run();

    expect(useDocumentStore.getState().locked.size).toBe(0);
  });

  it("should take them all the same way when only some are", () => {
    useDocumentStore.getState().setLocked(["a"], true);
    useDocumentStore.getState().select(["a", "b"]);

    expect(toggleLockedCommand.isActive?.()).toBe(false);

    toggleLockedCommand.run();

    expect([...useDocumentStore.getState().locked]).toEqual(["a", "b"]);
  });

  it("should not be on while nothing is selected", () => {
    useDocumentStore.getState().setLocked(["a"], true);

    expect(toggleLockedCommand.isActive?.()).toBe(false);
  });

  it("should be no step of the history", () => {
    const { history } = useDocumentStore.getState();

    useDocumentStore.getState().select(["a"]);
    toggleLockedCommand.run();

    expect(useDocumentStore.getState().history).toBe(history);
  });
});
