import { describe, expect, it } from "vitest";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { toggleAlignTargetCommand } from "./toggle-align-target.command.ts";



describe("the align to the screen command", () => {
  it("should align against the screen, and against the selection again", () => {
    expect(toggleAlignTargetCommand.isActive?.()).toBe(false);

    toggleAlignTargetCommand.run();

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SCREEN);
    expect(toggleAlignTargetCommand.isActive?.()).toBe(true);

    toggleAlignTargetCommand.run();

    expect(useSettingsStore.getState().settings.canvas.alignTo).toBe(EAlignTarget.SELECTION);
  });
});
