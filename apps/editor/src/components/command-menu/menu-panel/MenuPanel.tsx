import type { JSX } from "react";

import type { IMenuItem } from "../../../core/types/menu.type.ts";
import type { IMenuPanelProps } from "../../../core/types/props/menu-panel.props.type.ts";

import { t } from "@satd/language";
import { ArrowLeft, Search } from "lucide-react";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef } from "react";
import { readLeftCaret } from "../../../core/ahead/ahead.helper.ts";
import { requestLibraries } from "../../../core/command-menu/library.helper.ts";
import { toSearch } from "../../../core/command-menu/match.helper.ts";
import { findAside } from "../../../core/command-menu/place.helper.ts";
import { prepareMenu } from "../../../core/command-menu/prepare.helper.ts";
import { ROOT_PAGE } from "../../../core/command-menu/root.helper.ts";
import { MENU_ROW_HEIGHT } from "../../../core/consts/menu.const.ts";
import { useCommandMenu } from "../../../hooks/command-menu.hook.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { useVirtualList } from "../../../hooks/virtual-list.hook.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import MenuCount from "../menu-count/MenuCount.tsx";
import MenuKeys from "../menu-keys/MenuKeys.tsx";
import MenuRow from "../menu-row/MenuRow.tsx";



/**
 * @description
 * A line of the list: a heading, or a row with its place among the rows and the heading it is under
 */
type TLine = { readonly heading: string } | { readonly heading: string | null; readonly index: number; readonly item: IMenuItem };

/**
 * @description
 * Tell what Enter does to a row, in a word
 *
 * @param item - The row, or undefined while none is on
 * @returns The word, or null when it does nothing
 */
function describeEnter(item: IMenuItem | undefined): string | null {
  if (item === undefined || (item.problem ?? null) !== null) {
    return null;
  }

  return item.open !== undefined ? t("commandMenu.menuPanel.open") : item.active !== undefined ? t("commandMenu.menuPanel.switch") : t("commandMenu.menuPanel.choose");
}

/**
 * @description
 * What the command menu holds: the field, over it the level it is on with the way back, and under it what the level lists for what is typed.
 * The field keeps the focus all along, and says which row is on. Only the rows in view are rendered, however many there are.
 * Whoever does not see it is told how many there are once the typing rests, and which one is on.
 * It is loaded once the menu is opened first, or while the browser has nothing else to do, and goes on from what was typed and pressed until then.
 *
 * @param props - The menu panel props
 * @returns The rendered menu
 */
function MenuPanel(props: IMenuPanelProps): JSX.Element {
  const { ahead, start, onAside } = props;
  const menu = useCommandMenu(start);
  const { page, depth, text, listing, items, active, chosen } = menu;
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const menuRef = useRef(menu);
  const game = useGameStore(state => state.game);
  const names = useModelStore(state => state.names);
  const search = useMemo(() => listing.isNear === true || text.trim() === "" ? null : toSearch(text), [listing, text]);

  const lines = useMemo(() => {
    let index = 0;

    return listing.sections.flatMap(({ title, rows }): ReadonlyArray<TLine> => [
      ...title === null ? [] : [{ heading: title }],
      ...rows.map(item => ({ heading: title, item, index: index++ })),
    ]);
  }, [listing]);

  const { ref, window, height, reveal } = useVirtualList<HTMLDivElement>(lines.length, MENU_ROW_HEIGHT, 4);
  const line = lines.findIndex(candidate => "item" in candidate && candidate.index === active);
  const said = items.length === 0 ? listing.note ?? t("commandMenu.nothingIsListed") : `${listing.note ?? ""} ${t("common.results", { count: items.length })}`.trim();

  // What the rows call is the menu as it is by then, and never changes itself: a row renders again only when what it shows does.
  useLayoutEffect(() => {
    menuRef.current = menu;
  });

  const onPoint = useCallback((index: number) => menuRef.current.point(index), []);
  const onChoose = useCallback((index: number) => menuRef.current.choose(index), []);

  // The row that is on is brought into view, with the heading over the first one.
  useLayoutEffect(() => {
    if (active <= 0 && ref.current !== null) {
      ref.current.scrollTop = 0;
    }
    else if (line !== -1) {
      reveal(line);
    }
  }, [active, line, listing, reveal, ref]);

  usePickerStart(inputRef, ahead, true);

  // A level opens with the focus in its field: at the end of what stands there, or around all of it when it is there to be replaced,
  // which what was typed before the menu was there is not: the caret stays where it is in that.
  useLayoutEffect(() => {
    const field = inputRef.current;

    if (field !== null) {
      field.focus();
      field.setSelectionRange(...readLeftCaret(field.value) ?? [page.isReplaced === true && field.value === page.start ? 0 : field.value.length, field.value.length]);
    }
  }, [page]);

  // On a level whose values show on the canvas, the menu makes room for what they change.
  useLayoutEffect(() => onAside(page.trial === undefined ? null : findAside(page.id)), [page, onAside]);

  // What is only known of the user's own game is asked for as the menu opens, and everything is made ready for the first letter meanwhile.
  useEffect(() => void requestLibraries(), [game]);
  useEffect(prepareMenu, [game, names]);

  return (
    <>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b px-3">
        {page === ROOT_PAGE
          ? <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          : (
              <>
                {depth > 0 && (
                  <Tooltip>
                    <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("commandMenu.menuPanel.back")} tabIndex={-1} className="-ms-1.5" onMouseDown={event => event.preventDefault()} onClick={menu.back} />}>
                      <ArrowLeft className="size-4 rtl:-scale-x-100" />
                    </TooltipTrigger>

                    <TooltipContent align="start">
                      {t("commandMenu.menuPanel.back")}
                      <Kbd>Esc</Kbd>
                    </TooltipContent>
                  </Tooltip>
                )}
                <span className="max-w-[45%] shrink-0 truncate rounded-sm bg-accent px-1.5 text-xs leading-5 font-medium">{page.title}</span>
              </>
            )}
        <input
          ref={inputRef}
          role="combobox"
          aria-label={page.title}
          aria-expanded
          aria-autocomplete="list"
          aria-controls={`${id}-list`}
          aria-activedescendant={active === -1 ? undefined : `${id}-${active}`}
          spellCheck={false}
          autoComplete="off"
          data-free-name={page.isFreeName === true ? "" : undefined}
          readOnly={page.press !== undefined}
          value={text}
          placeholder={page.placeholder}
          className="h-full min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
          onChange={event => menu.type(event.target.value)}
          onKeyDown={menu.press}
        />
      </div>

      {listing.note !== null && <p data-slot="menu-note" className="shrink-0 px-3 pt-2.5 pb-1.5 text-xs text-pretty text-muted-foreground">{listing.note}</p>}

      <div
        ref={ref}
        id={`${id}-list`}
        role="listbox"
        aria-label={page.title}
        className="relative mb-1 overflow-x-hidden overflow-y-auto overscroll-contain"
        style={{ height: `min(${height}px, 25rem, 60dvh)` }}
      >
        <div aria-hidden="true" role="presentation" style={{ height }} />
        {lines.slice(window.start, window.end).map((shown, offset) => {
          const top = (window.start + offset) * MENU_ROW_HEIGHT;

          return "item" in shown
            ? (
                <MenuRow
                  key={shown.item.id}
                  id={`${id}-${shown.index}`}
                  item={shown.item}
                  search={search}
                  heading={shown.heading}
                  active={shown.index === active}
                  chosen={shown.item.id === chosen}
                  index={shown.index}
                  count={items.length}
                  top={top}
                  onPoint={onPoint}
                  onChoose={onChoose}
                />
              )
            : (
                <div key={`heading ${shown.heading}`} role="presentation" className="absolute inset-x-3 flex items-end truncate pb-1 text-xs font-semibold text-muted-foreground" style={{ top, height: MENU_ROW_HEIGHT }}>
                  {shown.heading}
                </div>
              );
        })}
      </div>

      <MenuKeys count={items.length} enter={describeEnter(items[active])} isNested={depth > 0} />
      <MenuCount message={said} />
    </>
  );
}

export default MenuPanel;
