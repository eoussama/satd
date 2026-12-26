import type { JSX, PointerEvent } from "react";

import type { IMenuRowProps } from "../../../core/types/props/menu-row.props.type.ts";

import { Check, ChevronRight } from "lucide-react";
import { memo } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { findMarks } from "../../../core/command-menu/match.helper.ts";
import { MENU_ROW_HEIGHT } from "../../../core/consts/menu.const.ts";
import { cn } from "../../../core/utils/cn.ts";
import { Kbd } from "../../ui/kbd.tsx";
import MarkedText from "../marked-text/MarkedText.tsx";
import MenuMark from "../menu-mark/MenuMark.tsx";



/**
 * @description
 * A row of the command menu: its small picture, what it is called with the letters that were typed marked, and where in the editor it is.
 * At its end are what it is set to, the shortcut that does it, a switch for what is on or off, and an arrow for what opens a level.
 * One that cannot be done now is quiet, and says why in the place of all that.
 * It is not a control of its own: the field has the focus, and says which row is on.
 *
 * @param props - The menu row props
 * @returns The rendered row
 */
function MenuRow(props: IMenuRowProps): JSX.Element {
  const { id, item, search, heading, active, chosen, index, count, top, onPoint, onChoose } = props;
  const { title, value, shortcut, swatch, mark } = item;
  const problem = item.problem ?? null;
  const place = item.place !== undefined && item.place !== heading ? item.place : null;
  const isSwitch = item.active !== undefined;
  const state = isSwitch ? (item.active === null ? "Mixed" : item.active ? "On" : "Off") : value;
  const said = [title, place, problem ?? state, chosen ? "set now" : null, shortcut].filter(part => part !== null && part !== undefined && part !== "").join(", ");

  /**
   * @description
   * Take the row as the one that is on once the pointer moves over it. A list that moves under a pointer at rest is told of as a move too.
   *
   * @param event - The move
   */
  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    if (!active && (event.movementX !== 0 || event.movementY !== 0)) {
      onPoint(index);
    }
  };

  return (
    <div
      id={id}
      role="option"
      aria-label={said}
      aria-selected={active}
      aria-disabled={problem !== null || undefined}
      aria-setsize={count}
      aria-posinset={index + 1}
      data-item={item.id}
      className={cn("absolute inset-x-1 flex cursor-pointer items-center gap-2 rounded-md px-2 text-sm", active && "bg-accent", problem !== null && "cursor-default")}
      style={{ top, height: MENU_ROW_HEIGHT }}
      onPointerMove={onPointerMove}
      onMouseDown={event => event.preventDefault()}
      onClick={() => onChoose(index)}
    >
      {mark !== undefined && <MenuMark mark={mark} />}
      <span className={cn("max-w-[70%] shrink-0 truncate", problem !== null && "opacity-60")}>
        <MarkedText text={title} marks={search === null || item.isTyped === true ? [] : findMarks(title, search)} />
      </span>
      {place !== null && <span className="min-w-0 truncate text-xs text-muted-foreground">{place}</span>}

      <span className="ml-auto flex min-w-0 items-center justify-end gap-2 text-xs text-muted-foreground">
        {problem !== null && <span className="truncate">{problem}</span>}
        {problem === null && (
          <>
            {!isSwitch && value !== undefined && value !== "" && <span className="truncate tabular-nums">{value}</span>}
            {swatch !== undefined && (
              <span className="size-4 shrink-0 overflow-hidden rounded-sm border border-input bg-checker">
                <span className="block size-full" style={{ backgroundColor: toCssColor(swatch) }} />
              </span>
            )}
            {isSwitch && item.active === null && <span>Mixed</span>}
            {isSwitch && (
              <span data-on={item.active === true || undefined} className="flex h-4 w-7 shrink-0 items-center rounded-full bg-input data-on:bg-primary">
                <span className={cn("block size-3 rounded-full", item.active === true ? "translate-x-3.5 bg-primary-foreground" : "translate-x-0.5 bg-foreground")} />
              </span>
            )}
            {chosen && <Check className="size-3.5 shrink-0 text-foreground" />}
          </>
        )}
        {shortcut !== undefined && shortcut !== null && <Kbd className={cn("shrink-0", active && "bg-background/50")}>{shortcut}</Kbd>}
        {problem === null && item.open !== undefined && <ChevronRight className="size-3.5 shrink-0" />}
      </span>
    </div>
  );
}

// A key that goes from row to row changes two of them, and a list has as many as fit the window: the others stay as they are.
export default memo(MenuRow);
