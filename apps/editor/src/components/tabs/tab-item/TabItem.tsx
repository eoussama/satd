import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TTabMark } from "../../../core/enums/tab-mark.enum.ts";
import type { ITabItemProps } from "../../../core/types/props/tab-item.props.type.ts";

import { AppWindow, CircleAlert, CircleDot, LoaderCircle, X } from "lucide-react";
import { memo } from "react";
import { TAB_MARK_WORDS, TAB_PANEL_ID } from "../../../core/consts/tab.const.ts";
import { ETabMark } from "../../../core/enums/tab-mark.enum.ts";
import { toTabId } from "../../../core/tabs/mark.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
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
 * The one that is on has the color of the canvas under it, a line along its top and heavier letters, so that no shade says it alone.
 * It says nothing more than that: what is done with it is heard by the strip it is in.
 *
 * The cross is for the pointer, and no button: a tab can hold none. The Delete key closes the tab that has the focus, which the tab says of itself,
 * and there is a command that closes the one that is on.
 *
 * @param props - The tab item props
 * @returns The rendered tab
 */
const TabItem = memo((props: ITabItemProps): JSX.Element => {
  const { id, name, mark, on, busy } = props;
  const [Icon, color] = mark === null ? [null, ""] : MARKS[mark];
  const said = mark === null ? name : `${name}, ${TAB_MARK_WORDS[mark]}`;

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <div
            id={toTabId(id)}
            role="tab"
            tabIndex={on ? 0 : -1}
            aria-label={mark === null ? undefined : said}
            aria-selected={on}
            aria-controls={on ? TAB_PANEL_ID : undefined}
            aria-busy={busy || undefined}
            aria-keyshortcuts="Delete F2"
            data-tab={id}
            data-mark={mark ?? undefined}
            className={cn(
              "group/tab relative flex max-w-(--tab-width) min-w-0 flex-[1_1_0] cursor-default items-center gap-1.5 border-r pr-1 pl-3 text-xs outline-none select-none after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border-2 focus-visible:after:border-ring data-dragged:relative data-dragged:z-20 group-data-dragging/tabs:not-data-dragged:transition-transform motion-reduce:transition-none",
              on
                ? "sticky inset-x-0 z-10 bg-surround font-medium text-foreground shadow-[-1px_0_0_var(--border)] before:absolute before:inset-x-0 before:top-0 before:h-0.5 before:bg-primary"
                : "bg-panel text-muted-foreground shadow-[inset_0_-1px_0_var(--border)] hover:bg-muted hover:text-foreground",
            )}
          />
        )}
      >
        {busy
          ? <LoaderCircle aria-hidden="true" className="size-3.5 shrink-0 animate-late" />
          : Icon !== null && <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", color)} />}
        <span data-slot="tab-name" className="min-w-0 flex-1 truncate">{name}</span>

        <span
          aria-hidden="true"
          data-tab-close=""
          className={cn(
            "size-6 shrink-0 items-center justify-center rounded-sm text-muted-foreground hover:bg-accent hover:text-foreground [&_svg]:size-3.5",
            on ? "flex" : "hidden group-hover/tab:flex",
          )}
        >
          <X />
        </span>
      </TooltipTrigger>
      <TooltipContent align="start" className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">
        {said}
      </TooltipContent>
    </Tooltip>
  );
});

TabItem.displayName = "TabItem";

export default TabItem;
