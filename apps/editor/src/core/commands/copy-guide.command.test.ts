import { describe, expect, it, vi } from "vitest";

import * as file from "../sheet/file.helper.ts";
import { copyGuideCommand } from "./copy-guide.command.ts";



describe("the command that copies the guide for AI chats", () => {
  it("should copy it, whatever has the focus and whatever the document holds", () => {
    const run = vi.spyOn(file, "copyGuide").mockResolvedValue();

    expect(copyGuideCommand.isAvailable()).toBe(true);
    expect(copyGuideCommand.whileTyping).toBe(true);

    copyGuideCommand.run();

    expect(run).toHaveBeenCalledOnce();
    run.mockRestore();
  });
});
