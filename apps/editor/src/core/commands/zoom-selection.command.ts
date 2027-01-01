import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";



/**
 * @description
 * Fit the selected TextDraws in the view: all of them whole, each where the game puts it on the target screen,
 * as large as they go, in the middle of what the rulers leave of the stage
 */
export const zoomSelectionCommand: ICommand = {
  id: ECommand.ZOOM_SELECTION,
  title: t("commands.zoomToSelection"),
  words: t("commands.focusFrameFindGoTo"),
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+2"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { history, selection } = useDocumentStore.getState();
    const bounds = getSelectionBounds(selection, history.present.state, readScreenLayout());

    if (bounds !== null) {
      useViewStore.getState().fit(bounds);
    }
  },
};
