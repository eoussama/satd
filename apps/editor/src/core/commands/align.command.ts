import type { TRectAlignment } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { ERectAlignment } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { alignTextDraws } from "../arrange/arrange.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { countArranged, readAlignTarget, readArranged } from "./arrange.helper.ts";



/**
 * @description
 * Make the command that aligns the selected TextDraws on one line, as one step
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param alignment - The line it aligns them on
 * @param words - What else people call it, beside what they call all of them
 * @returns The command
 */
function createAlign(id: TCommand, title: string, shortcut: string, alignment: TRectAlignment, words: string = ""): ICommand {
  return {
    id,
    title,
    words: `${t("commands.arrangeLineUpPlace")}${words === "" ? "" : `, ${words}`}`,
    group: ECommandGroup.ARRANGE,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: false,
    isAvailable: () => countArranged() > 0,
    run: () => useDocumentStore.getState().change(title, document => alignTextDraws(document, readArranged(), readScreenLayout(), alignment, readAlignTarget())),
  };
}

/**
 * @description
 * The commands that align the selected TextDraws, by what the game draws of each. Several are aligned to the rectangle
 * around them all or to the game's screen, whichever was chosen, and one alone is aligned to the screen.
 */
export const ALIGN_COMMANDS: ReadonlyArray<ICommand> = [
  createAlign(ECommand.ALIGN_LEFT, t("commands.align.alignLeft"), "alt+a", ERectAlignment.LEFT),
  createAlign(ECommand.ALIGN_CENTER, t("commands.align.alignCenter"), "alt+h", ERectAlignment.CENTER, t("commands.centerHorizontallyHorizontalCenter")),
  createAlign(ECommand.ALIGN_RIGHT, t("commands.align.alignRight"), "alt+d", ERectAlignment.RIGHT),
  createAlign(ECommand.ALIGN_TOP, t("commands.align.alignTop"), "alt+w", ERectAlignment.TOP),
  createAlign(ECommand.ALIGN_MIDDLE, t("commands.align.alignMiddle"), "alt+v", ERectAlignment.MIDDLE, t("commands.centerVerticallyVerticalCenter")),
  createAlign(ECommand.ALIGN_BOTTOM, t("commands.align.alignBottom"), "alt+s", ERectAlignment.BOTTOM),
];
