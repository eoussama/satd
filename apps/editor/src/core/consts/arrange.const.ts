import type { LucideIcon } from "lucide-react";

import type { TCommand } from "../enums/command.enum.ts";

import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceBetween,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceBetween,
  ArrowDown,
  ArrowUp,
  BringToFront,
  CaretsToAxisDashedHorizontal,
  CaretsToAxisDashedVertical,
  SendToBack,
} from "lucide-react";
import { ECommand } from "../enums/command.enum.ts";



/**
 * @description
 * A command and the icon that stands for it wherever it is offered
 */
export type TCommandIcon = readonly [command: TCommand, icon: LucideIcon];

/**
 * @description
 * The commands that move the selected TextDraws in the order of their scope, from the top of the list of layers down
 */
export const ORDER_ICONS: ReadonlyArray<TCommandIcon> = [
  [ECommand.BRING_TO_FRONT, BringToFront],
  [ECommand.BRING_FORWARD, ArrowUp],
  [ECommand.SEND_BACKWARD, ArrowDown],
  [ECommand.SEND_TO_BACK, SendToBack],
];

/**
 * @description
 * The commands that align the selected TextDraws: across the screen, then down it
 */
export const ALIGN_ICONS: ReadonlyArray<TCommandIcon> = [
  [ECommand.ALIGN_LEFT, AlignStartVertical],
  [ECommand.ALIGN_CENTER, AlignCenterVertical],
  [ECommand.ALIGN_RIGHT, AlignEndVertical],
  [ECommand.ALIGN_TOP, AlignStartHorizontal],
  [ECommand.ALIGN_MIDDLE, AlignCenterHorizontal],
  [ECommand.ALIGN_BOTTOM, AlignEndHorizontal],
];

/**
 * @description
 * The commands that spread the selected TextDraws evenly
 */
export const DISTRIBUTE_ICONS: ReadonlyArray<TCommandIcon> = [
  [ECommand.DISTRIBUTE_HORIZONTALLY, AlignHorizontalSpaceBetween],
  [ECommand.DISTRIBUTE_VERTICALLY, AlignVerticalSpaceBetween],
];

/**
 * @description
 * The commands that mirror the selected pictures. The icons are named for the axis a picture is mirrored over.
 */
export const FLIP_ICONS: ReadonlyArray<TCommandIcon> = [
  [ECommand.FLIP_HORIZONTALLY, CaretsToAxisDashedVertical],
  [ECommand.FLIP_VERTICALLY, CaretsToAxisDashedHorizontal],
];
