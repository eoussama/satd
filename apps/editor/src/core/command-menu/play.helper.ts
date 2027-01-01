import type { IMenuItem, TMenuControl } from "../types/menu.type.ts";

import { t } from "@satd/language";
import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { usePlayStore } from "../../state/play.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { copyText } from "../clipboard/text.helper.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { isHudShown, showHud } from "../hud/parts.helper.ts";
import { changeHover, followHover, setHoverNamed, showHover } from "../palette/hover.helper.ts";
import { writeSelectCall } from "../play/select.helper.ts";
import { beginViewTrial, readView } from "./trial.helper.ts";



/**
 * @description
 * What is set in the preview, which has the screen as a player sees it. Each is set for the next time it opens as well.
 * The HUD is the one that shows over the canvas too, and the chat, which is switched beside it, is among the settings of what the game shows.
 */
export const PLAY_CONTROLS: ReadonlyArray<TMenuControl> = [
  {
    id: "view:hud",
    group: EMenuGroup.VIEW,
    title: "HUD",
    place: t("commandMenu.whatTheGameShows"),
    words: t("commandMenu.theGamesHudMapHealthMoneyPreview"),
    kind: EMenuControl.SWITCH,
    read: () => isHudShown(useSettingsStore.getState().settings.hud),
    write: showHud,
  },
  {
    id: "view:selecting",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.play.selecting"),
    place: t("commandMenu.play.preview"),
    words: t("commandMenu.selecttextdrawClickCursorMousePointAt"),
    kind: EMenuControl.SWITCH,
    read: () => usePlayStore.getState().isSelecting,
    write: isOn => usePlayStore.getState().setSelecting(isOn),
  },
  {
    id: "view:click-areas",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.play.clickAreas"),
    place: t("commandMenu.play.preview"),
    words: t("commandMenu.clickableHitBoxesRectanglesSelectable"),
    kind: EMenuControl.SWITCH,
    read: () => usePlayStore.getState().showsAreas,
    write: isOn => usePlayStore.getState().setAreas(isOn),
  },
  {
    id: "view:hover-color",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.play.hoverColor"),
    place: t("commandMenu.play.preview"),
    words: t("commandMenu.highlightSelecttextdrawSelectionColorPointedAt"),
    // Whoever types "color" alone has another in mind, which is set more often.
    weight: -20,
    kind: EMenuControl.COLOR,
    read: () => readView().hoverColor,
    write: changeHover,
    show: color => showHover(color, readView()),
    following: { read: () => readView().hoverNamed, write: followHover, show: setHoverNamed },
    trial: beginViewTrial,
  },
];

/**
 * @description
 * Make the row that copies the line of a script that starts the selection
 *
 * @returns The item, which says the line
 */
export function toSelectItem(): IMenuItem {
  const line = writeSelectCall(useViewStore.getState(), useDocumentStore.getState().history.present.state, useExportStore.getState().settings);

  return {
    id: "view:copy-select",
    group: EMenuGroup.VIEW,
    title: t("commandMenu.copyTheLineThatStartsTheSelection"),
    place: t("commandMenu.play.preview"),
    words: t("commandMenu.selecttextdrawHoverColorPawn"),
    value: line,
    returns: true,
    run: () => void copyText(line, t("commandMenu.copiedTheLineThatStartsTheSelection")),
  };
}
