import type { ICommand } from "../types/command.type.ts";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { canvasToWorldRect } from "../view/units.helper.ts";



/**
 * @description
 * Fit the selected TextDraws in the view: all of them whole, as large as they go, in the middle of what the rulers leave of the stage
 */
export const zoomSelectionCommand: ICommand = {
  id: ECommand.ZOOM_SELECTION,
  title: "Zoom to selection",
  group: ECommandGroup.VIEW,
  shortcuts: ["shift+2"],
  whileTyping: false,
  repeats: false,
  isAvailable: () => useDocumentStore.getState().selection.length > 0,
  run: () => {
    const { history, selection } = useDocumentStore.getState();
    const { screen, fit } = useViewStore.getState();
    const bounds = getSelectionBounds(selection, history.present.state);

    if (bounds !== null) {
      fit(canvasToWorldRect(bounds, screen));
    }
  },
};
