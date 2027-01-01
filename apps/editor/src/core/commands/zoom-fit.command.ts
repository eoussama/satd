import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useViewStore } from "../../state/view.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Fit the game's screen in the view: whole, as large as it goes, in the middle of what the rulers leave of the stage
 */
export const zoomFitCommand: ICommand = {
  id: ECommand.ZOOM_FIT,
  title: t("commands.zoomToFit"),
  words: t("commands.wholeScreenShowAllResetTheView"),
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+1"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => {
    const { stage } = useViewStore.getState();

    return stage.width > 0 && stage.height > 0;
  },
  run: () => useViewStore.getState().fitScreen(),
};
