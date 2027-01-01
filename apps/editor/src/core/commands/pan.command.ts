import type { TDirection } from "@satd/snap";

import type { TCommand } from "../enums/command.enum.ts";
import type { ICommand } from "../types/command.type.ts";

import { t } from "@satd/language";
import { EDirection } from "@satd/snap";
import { useViewStore } from "../../state/view.state.ts";
import { KEY_PAN_SHARE } from "../consts/view.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * Which way what is on the canvas goes as the view moves each way, which is the other one
 */
const WAYS = {
  [EDirection.LEFT]: { x: 1, y: 0 },
  [EDirection.RIGHT]: { x: -1, y: 0 },
  [EDirection.UP]: { x: 0, y: 1 },
  [EDirection.DOWN]: { x: 0, y: -1 },
} as const;

/**
 * @description
 * Make a command that moves the view one way, by a share of what the stage shows. It runs again and again while its key is held.
 *
 * @param id - The id of the command
 * @param title - What it is called
 * @param shortcut - The shortcut it starts with
 * @param direction - Which way the view moves
 * @returns The command
 */
function createPan(id: TCommand, title: string, shortcut: string, direction: TDirection): ICommand {
  return {
    id,
    title,
    group: ECommandGroup.VIEW,
    shortcuts: [shortcut],
    whileTyping: false,
    repeats: true,
    isAvailable: () => true,
    run: () => {
      const { panBy, stage } = useViewStore.getState();
      const way = WAYS[direction];

      panBy({ x: Math.round(way.x * stage.width * KEY_PAN_SHARE), y: Math.round(way.y * stage.height * KEY_PAN_SHARE) });
    },
  };
}

/**
 * @description
 * The commands that move the view over the canvas with the keyboard, as a drag with the hand does: up and down with the page keys, and sideways with Shift
 */
export const PAN_COMMANDS: ReadonlyArray<ICommand> = [
  createPan(ECommand.PAN_UP, t("commands.pan.panUp"), "pageup", EDirection.UP),
  createPan(ECommand.PAN_DOWN, t("commands.pan.panDown"), "pagedown", EDirection.DOWN),
  createPan(ECommand.PAN_LEFT, t("commands.pan.panLeft"), "shift+pageup", EDirection.LEFT),
  createPan(ECommand.PAN_RIGHT, t("commands.pan.panRight"), "shift+pagedown", EDirection.RIGHT),
];
