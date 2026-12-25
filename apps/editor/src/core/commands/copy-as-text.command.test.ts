import { describe, expect, it, vi } from "vitest";

import * as file from "../sheet/file.helper.ts";
import { copyAsTextCommand } from "./copy-as-text.command.ts";



describe("the copy as text command", () => {
  it("should copy the text of the document, whatever has the focus", () => {
    const run = vi.spyOn(file, "copyAsText").mockResolvedValue();

    expect(copyAsTextCommand.isAvailable()).toBe(true);
    expect(copyAsTextCommand.whileTyping).toBe(true);

    copyAsTextCommand.run();

    expect(run).toHaveBeenCalledOnce();
    run.mockRestore();
  });
});
