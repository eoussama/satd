import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { commandMenuCommand } from "./command-menu.command.ts";



describe("the command that opens the command menu", () => {
  it("should open it from everywhere, with Control or Command and K, and close it again", () => {
    expect(commandMenuCommand.shortcuts).toEqual(["mod+k"]);
    expect(commandMenuCommand.whileTyping).toBe(true);
    expect(commandMenuCommand.isActive?.()).toBe(false);

    commandMenuCommand.run();

    expect(commandMenuCommand.isActive?.()).toBe(true);
    expect(useDialogStore.getState().menu).toBe(true);

    commandMenuCommand.run();

    expect(useDialogStore.getState().menu).toBe(false);
  });
});
