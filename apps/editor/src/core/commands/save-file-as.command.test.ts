import { afterEach, describe, expect, it, vi } from "vitest";

import { useProjectStore } from "../../state/project.state.ts";
import { createProjectFile } from "../../test/file.ts";
import { saveFileAsCommand } from "./save-file-as.command.ts";



describe("the save file as command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should always be available", () => {
    expect(saveFileAsCommand.isAvailable()).toBe(true);
  });

  it("should save the project as a new file named after it, whatever file it is tied to", async () => {
    const names: Array<string> = [];

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    useProjectStore.getState().attach(createProjectFile({ name: "old.satd.json" }));
    saveFileAsCommand.run();

    await vi.waitFor(() => expect(useProjectStore.getState().file?.name).toBe("Untitled.satd.json"));

    expect(names).toEqual(["Untitled.satd.json"]);
  });

  it("should keep its shortcut from the browser while typing, and not run again while it is held", () => {
    expect(saveFileAsCommand.shortcuts).toEqual(["mod+shift+s"]);
    expect(saveFileAsCommand.whileTyping).toBe(true);
    expect(saveFileAsCommand.repeats).toBe(false);
  });
});
