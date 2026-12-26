import { EAxis } from "@satd/snap";
import { describe, expect, it } from "vitest";

import { useDialogStore } from "../../state/dialog.state.ts";
import { GUIDE_LEVELS } from "../consts/guide.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { runCommand } from "./command.helper.ts";



describe("the commands that make a guide", () => {
  it.each([
    [ECommand.NEW_HORIZONTAL_GUIDE, EAxis.Y],
    [ECommand.NEW_VERTICAL_GUIDE, EAxis.X],
  ])("should have its place typed in the command menu: %s", (command, axis) => {
    runCommand(command);

    expect(useDialogStore.getState()).toMatchObject({ menu: true, level: GUIDE_LEVELS[axis] });
  });
});
