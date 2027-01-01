import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { listNewer, updateHere } from "../prefab/follow.helper.ts";



/**
 * @description
 * Bring every copy of the document up to date with its prefab, as one step
 */
export const updateCopiesCommand: ICommand = {
  id: ECommand.UPDATE_COPIES,
  title: t("commands.bringEveryCopyUpToDate"),
  words: t("commands.prefabsUpdateAllNewerSyncRefreshFollow"),
  group: ECommandGroup.EDIT,
  shortcuts: [],
  whileTyping: false,
  repeats: false,
  isAvailable: () => listNewer(useDocumentStore.getState().history.present.state).length > 0,
  run: () => updateHere(listNewer(useDocumentStore.getState().history.present.state)),
};
