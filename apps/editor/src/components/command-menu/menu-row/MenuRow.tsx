import type { JSX, PointerEvent } from "react";

import type { IMenuRowProps } from "../../../core/types/props/menu-row.props.type.ts";

import { joinParts, t } from "@satd/language";
import { Check, ChevronRight } from "lucide-react";
import { memo } from "react";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { findMarks } from "../../../core/command-menu/match.helper.ts";
import { MENU_ROW_HEIGHT } from "../../../core/consts/menu.const.ts";
import { EMenuMark } from "../../../core/enums/menu-mark.enum.ts";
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
  const isOn = item.active === true;
  const shown = isSwitch ? (item.active === null ? t("common.mixed") : null) : value;
  // It is called by the words it shows, in their order, for whoever asks for it by voice. What only a picture shows comes after them.
  const said = joinParts([title, place, problem ?? shown, shortcut, problem === null && isSwitch && item.active !== null ? (isOn ? t("common.on") : t("common.off")) : null, chosen ? t("commandMenu.menuRow.setNow") : null]
    .filter(part => part !== null && part !== undefined));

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
      {" "}
      {place !== null && <span className="min-w-0 truncate text-xs text-muted-foreground">{place}</span>}

      {" "}
      {/* The number of a color is short and is nothing with its end cut off: a long name of its palette gives way to it. */}
      <span className={cn("ms-auto flex items-center justify-end gap-2 text-xs text-muted-foreground", problem === null && mark?.kind === EMenuMark.COLOR ? "shrink-0" : "min-w-0")}>
        {problem !== null && <span className="truncate">{problem}</span>}
        {problem === null && (
          <>
            {shown !== null && shown !== undefined && shown !== "" && <span className="truncate tabular-nums">{shown}</span>}
            {swatch !== undefined && (
              <span className={cn("size-4 shrink-0 overflow-hidden rounded-sm border border-input bg-checker", item.isNamed === true && "rounded-full")}>
                <span className="block size-full" style={{ backgroundColor: toCssColor(swatch) }} />
              </span>
            )}
            {isSwitch && (
              <span data-slot="menu-switch" data-on={isOn || undefined} className="flex h-4 w-7 shrink-0 items-center rounded-full border border-transparent bg-track data-on:bg-primary-fill">
                <span className={cn("block size-3 rounded-full", isOn ? "translate-x-[0.8125rem] bg-primary-foreground rtl:-translate-x-[0.8125rem]" : "translate-x-px bg-knob rtl:-translate-x-px")} />
              </span>
            )}
            {chosen && <Check className="size-3.5 shrink-0 text-foreground" />}
          </>
        )}
        {" "}
        {shortcut !== undefined && shortcut !== null && <Kbd className={cn("shrink-0", active && "bg-background/50")}>{shortcut}</Kbd>}
        {problem === null && item.open !== undefined && <ChevronRight className="size-3.5 shrink-0 rtl:-scale-x-100" />}
      </span>
    </div>
  );
}

// A key that goes from row to row changes two of them, and a list has as many as fit the window: the others stay as they are.
export default memo(MenuRow);
