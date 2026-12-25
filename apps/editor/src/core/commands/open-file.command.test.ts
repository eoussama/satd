import { createDocument } from "@satd/model";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createProject, serializeProject } from "../project/project.helper.ts";
import { openFileCommand } from "./open-file.command.ts";



describe("the open file command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should always be available", () => {
    expect(openFileCommand.isAvailable()).toBe(true);
  });

  it("should ask for a file, and show the project of the one that is picked", async () => {
    const text = serializeProject(createProject(createDocument({ name: "Speedometer" })));

    vi.spyOn(HTMLInputElement.prototype, "click").mockImplementation(function (this: HTMLInputElement) {
      Object.defineProperty(this, "files", { value: [new File([text], "speedometer.satd.json")] });
      this.dispatchEvent(new Event("change"));
    });
    openFileCommand.run();

    await vi.waitFor(() => expect(useDocumentStore.getState().history.present.state.name).toBe("Speedometer"));

    expect(useProjectStore.getState().file?.name).toBe("speedometer.satd.json");
  });

  it("should keep its shortcut from the browser while typing, and not run again while it is held", () => {
    expect(openFileCommand.shortcuts).toEqual(["mod+o"]);
    expect(openFileCommand.whileTyping).toBe(true);
    expect(openFileCommand.repeats).toBe(false);
  });
});
