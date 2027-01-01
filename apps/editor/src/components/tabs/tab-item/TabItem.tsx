import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TTabMark } from "../../../core/enums/tab-mark.enum.ts";
import type { ITabItemProps } from "../../../core/types/props/tab-item.props.type.ts";

import { joinParts, t } from "@satd/language";
import { AppWindow, CircleAlert, CircleDot, LoaderCircle, Pin, X } from "lucide-react";
import { memo, useState } from "react";
import { TAB_MARK_WORDS, TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETabMark } from "../../../core/enums/tab-mark.enum.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { toTabId } from "../../../core/tabs/mark.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import CommandKeys from "../../generic/command-keys/CommandKeys.tsx";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The icon and the color of each mark, which are those the status bar says the same with
 */
const MARKS: Readonly<Record<TTabMark, readonly [icon: LucideIcon, color: string]>> = {
  [ETabMark.AWAY]: [AppWindow, "text-warning"],
  [ETabMark.UNKEPT]: [CircleAlert, "text-destructive"],
  [ETabMark.BEHIND]: [CircleDot, "text-warning"],
};

/**
 * @description
 * The tab of a project: what the project is called, what there is to say of it, and the cross that closes it, on the one that is on and on the one pointed at.
 * One that is pinned has a pin before its name in place of the cross, and that of a prefab has the icon of prefabs there.
 * The one that is on has the color of the canvas under it, a line along its top and heavier letters, so that no shade says it alone.
 * It is as wide as its name, with the room of the cross kept in each, so that none is another width for being on or pointed at.
 * Where the tabs have less room than that the name takes the one of the cross first, for as long as that does not show.
 * It says nothing more than that: what is done with it is heard by the strip it is in.
 *
 * The cross is for the pointer, and no button: a tab can hold none. The Delete key closes the tab that has the focus, which the tab says of itself,
 * and there is a command that closes the one that is on. While the cross is pointed at the tooltip says what it does, with the shortcut of that command
 * where it does the same.
 *
 * @param props - The tab item props
 * @returns The rendered tab
 */
const TabItem = memo((props: ITabItemProps): JSX.Element => {
  const { id, name, mark, prefab, on, pinned, last, busy } = props;
  const [Icon, color] = mark === null ? [null, ""] : MARKS[mark];
  const [crossed, setCrossed] = useState(false);
  const said = joinParts([name, prefab ? t("layers.markPrefab") : "", pinned ? t("tabs.pinned") : "", mark === null ? "" : TAB_MARK_WORDS[mark]]);

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <div
            id={toTabId(id)}
            role="tab"
            tabIndex={on ? 0 : -1}
            aria-label={said === name ? undefined : said}
            aria-selected={on}
            aria-controls={on ? TAB_PANEL_ID : undefined}
            aria-busy={busy || undefined}
            aria-keyshortcuts={pinned ? "F2" : "Delete F2"}
            data-tab={id}
            data-pinned={pinned ? "" : undefined}
            data-mark={mark ?? undefined}
            className={cn(
              "group/tab relative flex w-(--tab-width,auto) max-w-45 min-w-20 shrink cursor-default items-center gap-1.5 ps-3 text-xs outline-none select-none after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border-2 focus-visible:after:border-ring data-dragged:relative data-dragged:z-20 group-data-dragging/tabs:not-data-dragged:transition-transform motion-reduce:transition-none",
              pinned ? "pe-3" : "pe-1",
              on
                ? "sticky inset-x-0 z-10 bg-surround font-medium text-foreground before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary"
                : "bg-panel text-muted-foreground shadow-[inset_0_-1px_0_var(--border)] hover:bg-muted hover:text-foreground data-pointed:bg-muted data-pointed:text-foreground",
            )}
          />
        )}
      >
        {pinned && !busy && <Pin aria-hidden="true" data-slot="tab-pin" className="size-3.5 shrink-0 text-primary" />}
        {busy && <LoaderCircle aria-hidden="true" className="size-3.5 shrink-0 animate-late" />}
        {prefab && !busy && <KindIcon kind={EToolKind.PREFAB} className="size-3.5 shrink-0" />}
        <span data-slot="tab-name" dir="auto" className="min-w-0 flex-auto truncate">{name}</span>
        {Icon !== null && <Icon aria-hidden="true" className={cn("size-3 shrink-0", color)} />}

        {!pinned && (
          <span
            aria-hidden="true"
            data-tab-close=""
            onPointerEnter={() => setCrossed(true)}
            onPointerLeave={() => setCrossed(false)}
            className={cn(
              "flex h-6 w-6 min-w-0 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5",
              on ? "shrink-0" : "invisible shrink-[9999] group-hover/tab:visible group-hover/tab:shrink-0 group-data-pointed/tab:visible group-data-pointed/tab:shrink-0",
            )}
          >
            <X />
          </span>
        )}

        {last && <span aria-hidden="true" className="absolute top-2 end-0 h-4 w-px bg-input" />}
      </TooltipTrigger>

      <TooltipContent align="start" className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">
        {crossed && !pinned ? t("tabs.tabItem.close") : said}
        {crossed && !pinned && on && <CommandKeys command={ECommand.CLOSE_PROJECT} />}
      </TooltipContent>
    </Tooltip>
  );
});

TabItem.displayName = "TabItem";

export default TabItem;
