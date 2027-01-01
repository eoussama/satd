import type { TNullable } from "@eoussama/core";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { THEME_COMMANDS } from "../commands/theme.command.ts";
import { ANNOUNCE_REST } from "../consts/announce.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { formatZoom } from "../view/zoom.helper.ts";



/**
 * @description
 * The commands that zoom
 */
const ZOOMS: ReadonlyArray<TCommand> = [ECommand.ZOOM_IN, ECommand.ZOOM_OUT, ECommand.ZOOM_ACTUAL, ECommand.ZOOM_FIT, ECommand.ZOOM_SELECTION];

/**
 * @description
 * The commands that make the editor dark, light or as the system is
 */
const THEMES: ReadonlyArray<TCommand> = THEME_COMMANDS.map(command => command.id);

/**
 * @description
 * What waits to be said of the command that ran last
 */
let waiting: TNullable<ReturnType<typeof setTimeout>> = null;

/**
 * @description
 * Say what a command that changes the view and not the document left behind: the zoom, the theme, or whether what it toggles is on now.
 * It is said the way the command menu says it.
 *
 * @param command - The command, after it ran
 * @returns What to tell, or null for a command whose doing shows in the document, or that opens something which takes the focus
 */
export function describeCommand(command: ICommand): TNullable<string> {
  if (ZOOMS.includes(command.id)) {
    return t("announce.command.zoomZoom", { zoom: formatZoom(useViewStore.getState().camera.zoom) });
  }

  if (THEMES.includes(command.id)) {
    return command.title;
  }

  const isOfView = command.group === ECommandGroup.VIEW || command.group === ECommandGroup.TOOL || command.id === ECommand.TOGGLE_ALIGN_TARGET;

  return isOfView && command.isActive !== undefined ? t("common.titleIsState", { title: command.title, state: command.isActive() ? t("common.on") : t("common.off") }) : null;
}

/**
 * @description
 * Tell a screen reader what a shortcut did to the view, which nothing that has the focus says. A shortcut that is held is told of once.
 *
 * @param command - The command the shortcut ran
 */
export function announceCommand(command: ICommand): void {
  if (describeCommand(command) === null) {
    return;
  }

  if (waiting !== null) {
    clearTimeout(waiting);
  }

  waiting = setTimeout(() => {
    waiting = null;
    useAnnounceStore.getState().say(describeCommand(command) ?? "");
  }, ANNOUNCE_REST);
}
