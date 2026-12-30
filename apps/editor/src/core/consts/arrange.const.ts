import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * The commands that move the selected TextDraws in the order of their scope, from the top of the list of layers down
 */
export const ORDER_IDS = [ECommand.BRING_TO_FRONT, ECommand.BRING_FORWARD, ECommand.SEND_BACKWARD, ECommand.SEND_TO_BACK] as const;

/**
 * @description
 * The commands that align the selected TextDraws: across the screen, then down it
 */
export const ALIGN_IDS = [ECommand.ALIGN_LEFT, ECommand.ALIGN_CENTER, ECommand.ALIGN_RIGHT, ECommand.ALIGN_TOP, ECommand.ALIGN_MIDDLE, ECommand.ALIGN_BOTTOM] as const;

/**
 * @description
 * The commands that spread the selected TextDraws evenly
 */
export const DISTRIBUTE_IDS = [ECommand.DISTRIBUTE_HORIZONTALLY, ECommand.DISTRIBUTE_VERTICALLY] as const;

/**
 * @description
 * The commands that mirror the selected pictures
 */
export const FLIP_IDS = [ECommand.FLIP_HORIZONTALLY, ECommand.FLIP_VERTICALLY] as const;

/**
 * @description
 * Every command that arranges what is selected, which the menus and the bar of the properties list by the groups above
 */
export type TArrangeCommand = typeof ORDER_IDS[number] | typeof ALIGN_IDS[number] | typeof DISTRIBUTE_IDS[number] | typeof FLIP_IDS[number];
