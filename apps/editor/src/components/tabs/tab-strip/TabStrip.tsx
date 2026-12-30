import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent, MouseEvent, PointerEvent, WheelEvent } from "react";

import type { IMenuChange } from "../../../core/types/menu-change.type.ts";

import { Plus } from "lucide-react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { TAB_FIELD_WIDTH, TAB_MIN_WIDTH } from "../../../core/consts/tab.const.ts";
import { renameDocument } from "../../../core/document/document.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { canCloseTab, closeTab } from "../../../core/tabs/closing.helper.ts";
import { dragTab } from "../../../core/tabs/drag.helper.ts";
import { goToTab } from "../../../core/tabs/going.helper.ts";
import { isPrefabTab, readTabMark, toTabId, toTabMark } from "../../../core/tabs/mark.helper.ts";
import { closeFocused, findTab, renameTab, revealTab } from "../../../core/tabs/strip.helper.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { isKeyboardWorked } from "../../../core/utils/keyboard.ts";
import { holdMenu } from "../../../core/utils/menu.ts";
import { useSaveReport } from "../../../hooks/save-report.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useTabsStore } from "../../../state/tabs.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import DocumentName from "../../layout/document-name/DocumentName.tsx";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import TabItem from "../tab-item/TabItem.tsx";
import TabMenu from "../tab-menu/TabMenu.tsx";



/**
 * @description
 * The middle button of the mouse, as the browser numbers them
 */
const MIDDLE_BUTTON = 1;

/**
 * @description
 * The strip of tabs over the stage: a tab for each project that is open, also while that is one, and the button that starts a new one.
 *
 * A tab is as wide as its name. Where there is less room they share it, down to a least width, and then the strip scrolls.
 * The one that is on never leaves it. The pinned ones stand before all others, with a line behind them.
 *
 * - A press goes to a tab, and a drag takes it to another place. A finger scrolls the strip, and goes to the tab it taps.
 * - The cross and the middle button close a tab, and the one that takes its place is as wide as it was until the pointer leaves, so that the next cross
 *   is where the last one was. A pinned one has no cross and stays: it is unpinned first, from its menu.
 * - A double click renames the project, in place.
 * - A right click opens the menu of the tab, once its project is on, and so does a finger that rests on it.
 * - By keyboard it is a list of tabs as WAI-ARIA has it: the arrow keys, Home and End go through them, Enter and the space bar go to the project,
 *   Delete closes it and F2 renames it.
 *
 * @returns The rendered strip
 */
function TabStrip(): JSX.Element {
  const tabs = useTabsStore(state => state.tabs);
  const going = useTabsStore(state => state.going);
  const renaming = useTabsStore(state => state.renaming);
  const on = useProjectStore(state => state.id);
  const away = useProjectStore(state => state.away);
  const isPrefab = useProjectStore(state => state.prefab !== null);
  const name = useSettledDocument(state => state.history.present.state.name);
  const { tone } = useSaveReport();
  const place = tabs.findIndex(tab => tab.id === on);
  const pinned = tabs.filter(tab => tab.isPinned).length;
  const scrollerRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const closedRef = useRef<TNullable<{ readonly place: number; readonly width: number }>>(null);
  const originRef = useRef<TNullable<HTMLElement>>(null);
  const middleRef = useRef<TNullable<HTMLElement>>(null);
  const pressedRef = useRef<TNullable<HTMLElement>>(null);

  useLayoutEffect(() => {
    if (scrollerRef.current !== null) {
      revealTab(scrollerRef.current);
    }
  }, [on, place, tabs.length]);

  // The one that takes the place of a tab the pointer closed is as wide, for as long as the pointer stays.
  useLayoutEffect(() => {
    const closed = closedRef.current;

    closedRef.current = null;

    if (closed !== null) {
      listRef.current?.querySelectorAll<HTMLElement>("[data-tab]")[closed.place]?.style.setProperty("--tab-width", `${closed.width}px`);
    }
  }, [tabs.length]);

  // A window that gets narrower leaves the one that is on where it is, which can be past the end by then.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const observer = new ResizeObserver(() => scroller !== null && revealTab(scroller));

    if (scroller !== null) {
      observer.observe(scroller);
    }

    return () => observer.disconnect();
  }, []);

  // The field opens for whoever works from the keyboard on the tab they were on, which has the keys again once it closes. For anyone else the canvas has.
  useLayoutEffect(() => {
    if (renaming) {
      const tab = document.getElementById(toTabId(on));

      originRef.current = isKeyboardWorked() ? tab : null;
      fieldRef.current?.style.setProperty("left", `${tab?.offsetLeft ?? 0}px`);
      fieldRef.current?.style.setProperty("width", `${Math.max(TAB_FIELD_WIDTH, tab?.offsetWidth ?? 0)}px`);
    }
  }, [on, renaming]);

  /**
   * @description
   * Close a tab with the pointer, and note where it was and how wide
   *
   * @param tab - The tab
   */
  const close = (tab: HTMLElement): void => {
    const id = tab.dataset.tab;

    if (id !== undefined && canCloseTab(id)) {
      closedRef.current = { place: tabs.findIndex(other => other.id === id), width: tab.getBoundingClientRect().width };
      void closeTab(id).then((isClosed) => {
        if (!isClosed) {
          closedRef.current = null;
        }
      });
    }
  };

  /**
   * @description
   * Have every tab be as wide as its name again, once the pointer is done closing them
   */
  const onPointerLeave = (): void => {
    closedRef.current = null;
    listRef.current?.querySelectorAll<HTMLElement>("[data-tab]").forEach(tab => tab.style.removeProperty("--tab-width"));
  };

  /**
   * @description
   * Go to the tab that is pressed, and take it along when the pointer moves. A finger does neither: it may be scrolling the strip.
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    const tab = findTab(event.target);

    pressedRef.current = null;

    if (tab === null || event.button !== 0 || event.ctrlKey || event.pointerType === "touch" || (event.target as Element).closest("[data-tab-close]") !== null) {
      return;
    }

    pressedRef.current = tab;
    void goToTab(tab.dataset.tab ?? "");

    if (listRef.current !== null && scrollerRef.current !== null) {
      dragTab(listRef.current, scrollerRef.current, tab, event.nativeEvent);
    }
  };

  /**
   * @description
   * Leave the focus where it is: the keys go on being for the canvas after a press on a tab, and none of them is for the tab.
   * The middle button starts no scrolling either, and the tab it is pressed on is noted.
   *
   * @param event - The button going down
   */
  const onMouseDown = (event: MouseEvent<HTMLDivElement>): void => {
    const tab = findTab(event.target);

    middleRef.current = event.button === MIDDLE_BUTTON ? tab : null;

    if (tab !== null) {
      event.preventDefault();
    }
  };

  /**
   * @description
   * Close the tab the middle button was pressed on and is let go of on. Safari tells of no click of that button before version 18.2, so it is heard here.
   * Firefox would paste with it on Linux.
   *
   * @param event - The button going up
   */
  const onMouseUp = (event: MouseEvent<HTMLDivElement>): void => {
    const tab = middleRef.current;

    if (event.button === MIDDLE_BUTTON) {
      event.preventDefault();
      middleRef.current = null;

      if (tab !== null && tab === findTab(event.target)) {
        close(tab);
      }
    }
  };

  /**
   * @description
   * Close the tab whose cross is clicked, and go to one that is clicked elsewhere, which only a finger and a screen reader have not gone to by then:
   * one that could not be read as it was pressed is not read again, which would be said twice
   *
   * @param event - The click
   */
  const onClick = (event: MouseEvent<HTMLDivElement>): void => {
    const tab = findTab(event.target);

    // Some versions of Safari tell of a click of the middle button as one of the main one.
    if (tab === null || event.button !== 0) {
      return;
    }

    if ((event.target as Element).closest("[data-tab-close]") !== null) {
      close(tab);
    }
    else if (event.detail === 0 || pressedRef.current !== tab) {
      void goToTab(tab.dataset.tab ?? "");
    }
  };

  /**
   * @description
   * Rename the project whose tab is double-clicked. Two clicks on the cross close two tabs.
   *
   * @param event - The double click
   */
  const onDoubleClick = (event: MouseEvent<HTMLDivElement>): void => {
    const tab = findTab(event.target);

    if (tab !== null && (event.target as Element).closest("[data-tab-close]") === null) {
      void renameTab(tab.dataset.tab ?? "");
    }
  };

  /**
   * @description
   * Go to the tab a menu is asked for on, before it opens: what is in it is done to the project that is on.
   * A project that is still to be read has its menu asked for again once it is there. Beside the tabs there is none.
   *
   * @param target - What the menu is asked for on
   * @param x - How far from the left of the window it is asked for, in CSS pixels
   * @param y - How far from its top
   * @returns True if the menu can open right away, false when it is not to
   */
  const prepareMenu = (target: TNullable<EventTarget>, x: number, y: number): boolean => {
    const tab = findTab(target);

    if (tab === null) {
      return false;
    }

    const going = goToTab(tab.dataset.tab ?? "");
    const isThere = tab.dataset.tab === useProjectStore.getState().id;

    if (!isThere) {
      void going.then(isShown => isShown && tab.dispatchEvent(new window.MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: x, clientY: y })));
    }

    return isThere;
  };

  /**
   * @description
   * Hear of a menu being asked for with the mouse or a key, before the menu does. From the keys it is about the tab they are on:
   * a browser asks for it at an edge of that, which the one beside it can share.
   *
   * @param event - What asks for the menu
   */
  const onContextMenu = (event: MouseEvent<HTMLDivElement>): void => {
    const target = isKeyboardWorked() ? findTab(document.activeElement) ?? event.target : event.target;

    if (!prepareMenu(target, event.clientX, event.clientY)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /**
   * @description
   * Hear of the menu opening for a finger that rests on the strip, which nothing asks for that is heard before
   *
   * @param isOpen - Whether it opens
   * @param details - What it opens for, and what keeps it from opening
   */
  const onMenuChange = (isOpen: boolean, details: IMenuChange): void => {
    const { event } = details;

    if (holdMenu(isOpen, details) && isOpen && "touches" in event) {
      const [{ clientX, clientY } = { clientX: 0, clientY: 0 }] = Array.from((event as TouchEvent).touches);

      if (!prepareMenu(event.target, clientX, clientY)) {
        details.cancel();
      }
    }
  };

  /**
   * @description
   * Go through the tabs with the keys, and do to the one that has the focus what each key is for
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const tab = findTab(event.target);
    const id = tab?.dataset.tab ?? "";

    if (tab === null || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    const all = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-tab]") ?? []);
    const index = all.indexOf(tab);
    const steps: Readonly<Record<string, number>> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: all.length - 1 };
    const step = steps[event.key];

    if (step !== undefined) {
      all.at(step % all.length)?.focus();
    }
    else if (event.key === "Enter" || event.key === " ") {
      void goToTab(id);
    }
    else if (event.key === "Delete") {
      void closeFocused(id);
    }
    else if (event.key === "F2") {
      void renameTab(id);
    }
    else {
      return;
    }

    event.preventDefault();
  };

  /**
   * @description
   * Scroll the strip with a wheel that only turns up and down
   *
   * @param event - The wheel turning
   */
  const onWheel = (event: WheelEvent<HTMLDivElement>): void => {
    if (!event.ctrlKey && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
      event.currentTarget.scrollLeft += event.deltaY;
    }
  };

  /**
   * @description
   * Close the field the project is renamed in
   *
   * @param left - Whether it was left for something else, which has the focus now
   */
  const onRenamed = (left: boolean): void => {
    const origin = originRef.current;

    useTabsStore.getState().rename(false);

    if (!left) {
      (origin ?? findCanvas())?.focus({ preventScroll: true });
    }
  };

  /**
   * @description
   * Rename the project, as one step, and close the field
   *
   * @param next - The name as it was typed
   * @param left - Whether the field was left for something else
   */
  const onRename = (next: string, left: boolean): void => {
    useDocumentStore.getState().change("Rename document", document => renameDocument(document, next));
    onRenamed(left);
  };

  return (
    <div className="flex min-w-0">
      <ContextMenu onOpenChange={onMenuChange}>
        <ContextMenuTrigger
          render={(
            <div
              ref={scrollerRef}
              data-slot="tab-scroller"
              className="relative min-w-20 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              onWheel={onWheel}
              onContextMenuCapture={onContextMenu}
              onPointerLeave={onPointerLeave}
            />
          )}
        >
          <div className="relative h-full" style={{ minWidth: tabs.length * TAB_MIN_WIDTH }}>
            <div
              ref={listRef}
              role="tablist"
              data-area-start=""
              aria-label="Open projects"
              className="group/tabs flex h-full"
              onPointerDown={onPointerDown}
              onMouseDown={onMouseDown}
              onMouseUp={onMouseUp}
              onClick={onClick}
              onDoubleClick={onDoubleClick}
              onKeyDown={onKeyDown}
            >
              {tabs.map((tab, index) => (
                <TabItem
                  key={tab.id}
                  id={tab.id}
                  name={tab.id === on ? name : tab.name}
                  mark={tab.id === on ? toTabMark(away, tone) : readTabMark(tab)}
                  prefab={tab.id === on ? isPrefab : isPrefabTab(tab)}
                  on={tab.id === on}
                  pinned={tab.isPinned}
                  last={index === pinned - 1 && index < tabs.length - 1}
                  busy={tab.id === going}
                />
              ))}
            </div>

            {renaming && (
              <div ref={fieldRef} className="absolute inset-y-0 z-20 flex items-center bg-surround px-1.5">
                <DocumentName name={name} onCommit={onRename} onCancel={() => onRenamed(false)} />
              </div>
            )}
          </div>
        </ContextMenuTrigger>

        <TabMenu />
      </ContextMenu>

      <div className="flex items-center px-1">
        <CommandButton command={ECommand.NEW_PROJECT} small align={ESide.LEFT}>
          <Plus />
        </CommandButton>
      </div>
    </div>
  );
}

export default TabStrip;
