import type { JSX } from "react";

import type { IGroupIconProps } from "../../../core/types/props/group-icon.props.type.ts";

import { Folder } from "lucide-react";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The icon of a group, wherever one is listed. It has no color of its own, as the kinds of TextDraws have: it stands for whatever is in it.
 * It is decoration: what it stands beside says in words that it is a group.
 *
 * @param props - The group icon props
 * @returns The rendered icon
 */
function GroupIcon(props: IGroupIconProps): JSX.Element {
  const { className } = props;

  return <Folder aria-hidden="true" data-kind="group" className={cn("text-muted-foreground", className)} />;
}

export default GroupIcon;
