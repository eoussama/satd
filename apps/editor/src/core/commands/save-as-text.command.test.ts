import { describe, expect, it, vi } from "vitest";

import * as file from "../sheet/file.helper.ts";
import { saveAsTextCommand } from "./save-as-text.command.ts";



describe("the save as text command", () => {
  it("should save the text of the document, whatever has the focus", () => {
    const run = vi.spyOn(file, "saveAsText").mockResolvedValue();

    expect(saveAsTextCommand.isAvailable()).toBe(true);
    expect(saveAsTextCommand.whileTyping).toBe(true);

    saveAsTextCommand.run();

    expect(run).toHaveBeenCalledOnce();
    run.mockRestore();
  });
});
