import { createTextDraw } from "@satd/model";
import { describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { newProjectCommand } from "./new-project.command.ts";



describe("the new project command", () => {
  it("should always be available", () => {
    expect(newProjectCommand.isAvailable()).toBe(true);
  });

  it("should leave the project being edited for a new, empty one", async () => {
    const { id } = useProjectStore.getState();

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "a", name: "A" })));
    newProjectCommand.run();

    await vi.waitFor(() => expect(useProjectStore.getState().id).not.toBe(id));

    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
    expect(useDocumentStore.getState().history.past).toEqual([]);
  });

  it("should have a shortcut the browser does not keep for a new window, and leave it to a field", () => {
    expect(newProjectCommand.shortcuts).toEqual(["mod+alt+n"]);
    expect(newProjectCommand.whileTyping).toBe(false);
    expect(newProjectCommand.repeats).toBe(false);
  });
});
