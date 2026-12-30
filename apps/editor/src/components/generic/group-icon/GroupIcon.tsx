import type { JSX } from "react";

import type { IGroupIconProps } from "../../../core/types/props/group-icon.props.type.ts";

import { Folder } from "lucide-react";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { findPrefab } from "../../../core/prefab/follow.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import KindIcon from "../kind-icon/KindIcon.tsx";



/**
 * @description
 * The icon of a group, wherever one is listed. It has no color of its own, as the kinds of TextDraws have: it stands for whatever is in it.
 * A copy of a prefab has the icon and the color of prefabs, for as long as this browser has the prefab.
 * It is decoration: what it stands beside says in words that it is a group.
 *
 * @param props - The group icon props
 * @returns The rendered icon
 */
function GroupIcon(props: IGroupIconProps): JSX.Element {
  const { copy, className } = props;
  const isCopy = usePrefabStore(() => findPrefab(copy) !== null);

  if (isCopy) {
    return <KindIcon kind={EToolKind.PREFAB} className={className} />;
  }

  return <Folder aria-hidden="true" data-kind="group" className={cn("text-muted-foreground", className)} />;
}

export default GroupIcon;
