import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TArrangeCommand } from "../../../core/consts/arrange.const.ts";
import type { IArrangeIconProps } from "../../../core/types/props/arrange-icon.props.type.ts";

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
import { ECommand } from "../../../core/enums/command.enum.ts";



/**
 * @description
 * The icon that stands for each command that arranges what is selected. Those that align and mirror are named
 * for the axis they line up on or mirror over, which is the other one than the command is named for.
 */
const ICONS: Readonly<Record<TArrangeCommand, LucideIcon>> = {
  [ECommand.BRING_TO_FRONT]: BringToFront,
  [ECommand.BRING_FORWARD]: ArrowUp,
  [ECommand.SEND_BACKWARD]: ArrowDown,
  [ECommand.SEND_TO_BACK]: SendToBack,
  [ECommand.ALIGN_LEFT]: AlignStartVertical,
  [ECommand.ALIGN_CENTER]: AlignCenterVertical,
  [ECommand.ALIGN_RIGHT]: AlignEndVertical,
  [ECommand.ALIGN_TOP]: AlignStartHorizontal,
  [ECommand.ALIGN_MIDDLE]: AlignCenterHorizontal,
  [ECommand.ALIGN_BOTTOM]: AlignEndHorizontal,
  [ECommand.DISTRIBUTE_HORIZONTALLY]: AlignHorizontalSpaceBetween,
  [ECommand.DISTRIBUTE_VERTICALLY]: AlignVerticalSpaceBetween,
  [ECommand.FLIP_HORIZONTALLY]: CaretsToAxisDashedVertical,
  [ECommand.FLIP_VERTICALLY]: CaretsToAxisDashedHorizontal,
};

/**
 * @description
 * The icon that stands for a command that arranges what is selected, wherever it is offered.
 * It says nothing to assistive technology: the command is named beside it.
 *
 * @param props - The arrange icon props
 * @returns The rendered icon
 */
function ArrangeIcon(props: IArrangeIconProps): JSX.Element {
  const Icon = ICONS[props.command];

  return <Icon aria-hidden />;
}

export default ArrangeIcon;
