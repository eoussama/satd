import { afterEach, describe, expect, it, vi } from "vitest";

import { useProjectStore } from "../../state/project.state.ts";
import { saveFileCommand } from "./save-file.command.ts";



describe("the save file command", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should always be available", () => {
    expect(saveFileCommand.isAvailable()).toBe(true);
  });

  it("should save the project as a file named after it, and tie the project to the file", async () => {
    const names: Array<string> = [];

    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:satd");
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    saveFileCommand.run();

    await vi.waitFor(() => expect(useProjectStore.getState().file?.name).toBe("Untitled.satd.json"));

    expect(names).toEqual(["Untitled.satd.json"]);
  });

  it("should keep its shortcut from the browser while typing, and not run again while it is held", () => {
    expect(saveFileCommand.shortcuts).toEqual(["mod+s"]);
    expect(saveFileCommand.whileTyping).toBe(true);
    expect(saveFileCommand.repeats).toBe(false);
  });
});
