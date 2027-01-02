import type { IHelpEntry } from "../types/help.type.ts";

import { t } from "@satd/language";
import { EHelpKind } from "../enums/help-kind.enum.ts";



/**
 * @description
 * Everything there is to read in the help, in the order it is listed. What each says is loaded once the help opens,
 * while what it is called is there from the start, for the command menu.
 */
export const HELP_ENTRIES: ReadonlyArray<IHelpEntry> = [
  { id: "firstScreen", kind: EHelpKind.TUTORIAL, title: t("helpTitle.firstScreen"), minutes: 4 },
  { id: "speedometer", kind: EHelpKind.TUTORIAL, title: t("helpTitle.speedometer"), minutes: 8 },
  { id: "shop", kind: EHelpKind.TUTORIAL, title: t("helpTitle.shop"), minutes: 8 },
  { id: "copies", kind: EHelpKind.TUTORIAL, title: t("helpTitle.copies"), minutes: 5 },
  { id: "colors", kind: EHelpKind.TUTORIAL, title: t("helpTitle.colors"), minutes: 3 },
  { id: "intoGamemode", kind: EHelpKind.TUTORIAL, title: t("helpTitle.intoGamemode"), minutes: 6 },
  { id: "groups", kind: EHelpKind.GUIDE, title: t("helpTitle.groups") },
  { id: "prefabs", kind: EHelpKind.GUIDE, title: t("helpTitle.prefabs") },
  { id: "palettes", kind: EHelpKind.GUIDE, title: t("common.palettes") },
  { id: "gameFiles", kind: EHelpKind.GUIDE, title: t("helpTitle.gameFiles") },
  { id: "text", kind: EHelpKind.GUIDE, title: t("helpTitle.text") },
  { id: "ai", kind: EHelpKind.GUIDE, title: t("helpTitle.ai") },
  { id: "letters", kind: EHelpKind.QUESTION, title: t("helpTitle.letters") },
  { id: "folder", kind: EHelpKind.QUESTION, title: t("helpTitle.folder") },
  { id: "kept", kind: EHelpKind.QUESTION, title: t("helpTitle.kept") },
  { id: "limits", kind: EHelpKind.QUESTION, title: t("helpTitle.limits") },
  { id: "characters", kind: EHelpKind.QUESTION, title: t("helpTitle.characters") },
  { id: "wrap", kind: EHelpKind.QUESTION, title: t("helpTitle.wrap") },
  { id: "clicks", kind: EHelpKind.QUESTION, title: t("helpTitle.clicks") },
  { id: "missing", kind: EHelpKind.QUESTION, title: t("helpTitle.missing") },
  { id: "scope", kind: EHelpKind.QUESTION, title: t("helpTitle.scope") },
  { id: "servers", kind: EHelpKind.QUESTION, title: t("helpTitle.servers") },
  { id: "screens", kind: EHelpKind.QUESTION, title: t("helpTitle.screens") },
  { id: "import", kind: EHelpKind.QUESTION, title: t("helpTitle.import") },
  { id: "pictures", kind: EHelpKind.QUESTION, title: t("helpTitle.pictures") },
  { id: "share", kind: EHelpKind.QUESTION, title: t("helpTitle.share") },
  { id: "move", kind: EHelpKind.QUESTION, title: t("helpTitle.move") },
  { id: "offline", kind: EHelpKind.QUESTION, title: t("helpTitle.offline") },
];

/**
 * @description
 * How many of the questions the help lists before all of them are asked for
 */
export const QUESTIONS_SHOWN = 4;
