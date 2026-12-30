import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from "react";

import type { IDropPlace, IPickMode } from "../../../core/types/layer.type.ts";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { LAYER_DRAG_SLOP, LAYER_ROW_HEIGHT } from "../../../core/consts/layers.const.ts";
import { SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { findDropPlace, findShownDropPlace, getDragScrollSpeed, moveTextDraws } from "../../../core/layers/reorder.helper.ts";
import { LAYER_SCOPES, toLayerOrder, toLayerRowId, toLayerRows } from "../../../core/layers/rows.helper.ts";
import { findStep, pickInList, settleSelection, stepInList } from "../../../core/layers/selection.helper.ts";
import { keepWithTab } from "../../../core/tabs/keeper.helper.ts";
import { isArrow, isKeyboardWorked, isPointerWorked, workKeyboard } from "../../../core/utils/keyboard.ts";
import { asksForMenu, placeMenu } from "../../../core/utils/menu.ts";
import { useLayerSearch } from "../../../hooks/layer-search.hook.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import { useVirtualList } from "../../../hooks/virtual-list.hook.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useHoverStore } from "../../../state/hover.state.ts";
import { useIssuesStore } from "../../../state/issues.state.ts";
import { useLayersStore } from "../../../state/layers.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import LayerGroup from "../layer-group/LayerGroup.tsx";
import LayerMenu from "../layer-menu/LayerMenu.tsx";
import LayerName from "../layer-name/LayerName.tsx";
import LayerRow from "../layer-row/LayerRow.tsx";
import LayerSearch from "../layer-search/LayerSearch.tsx";



/**
 * @description
 * A press of the main button on a row, which becomes a click or a drag
 */
interface IPress {

  /**
   * @description
   * The pointer that pressed
   */
  readonly pointer: number;

  /**
   * @description
   * The id of the TextDraw of the row
   */
  readonly id: string;

  /**
   * @description
   * The ids of the TextDraws a drag would carry: the whole selection when the row is of it, the row alone otherwise
   */
  readonly ids: ReadonlyArray<string>;

  /**
   * @description
   * Where the pointer pressed, across the window, in CSS pixels
   */
  readonly x: number;

  /**
   * @description
   * Where the pointer pressed, down the window, in CSS pixels
   */
  readonly y: number;

  /**
   * @description
   * Whether the row is to be selected alone once the button is released without a drag:
   * a press on one of several selected rows keeps them all, so that they can be dragged together
   */
  readonly deferred: boolean;
}

/**
 * @description
 * A drag of rows over the list
 */
interface IDrag {

  /**
   * @description
   * The ids of the TextDraws that are dragged
   */
  readonly ids: ReadonlyArray<string>;

  /**
   * @description
   * Where they would be dropped now, or null while the pointer is over no place they can go
   */
  readonly place: TNullable<IDropPlace>;
}

/**
 * @description
 * What a row of a TextDraw is found by from anything inside it
 */
const ROW = "[data-layer]";

/**
 * @description
 * What of a row is not the row to the pointer: its marks, and the field its name is typed in
 */
const NOT_ROW = "[data-row-action], input";

/**
 * @description
 * Find the id of the TextDraw whose row something is in
 *
 * @param target - What an event happened on
 * @returns The id, or null when it happened on no row, or on a mark or the field of one
 */
function findRow(target: EventTarget): TNullable<string> {
  if (!(target instanceof Element) || target.closest(NOT_ROW) !== null) {
    return null;
  }

  return target.closest<HTMLElement>(ROW)?.dataset.layer ?? null;
}

/**
 * @description
 * The list of layers: the TextDraws of the document as the game stacks them, a player's own over the global ones,
 * and in each scope the one drawn over the others first.
 *
 * - A click selects a row. With Shift it stretches the selection from the row clicked before, and with Control or Command
 *   it adds the row or takes it out. The arrow keys, Home, End and the page keys move through the list, and stretch the selection with Shift.
 *   With Control or Command they go to a row and leave the selection as it is, and the space bar adds the row they are on or takes it out.
 *   That is so for whoever came to the list with the keyboard. After a click the arrow keys and the space bar are those of the canvas:
 *   they nudge what was clicked, and pan.
 * - A double click on a row renames its TextDraw, as F2 does, and a right click opens the menu of what can be done with the selection.
 * - A drag moves the rows it carries, all the selected ones when it starts on one of them, to where the line shows,
 *   as one step. Dropped in the other scope they take that scope, which the line says before the drop. Escape gives the drag up.
 *   The list scrolls under a drag that is held near its top or its bottom, faster the longer it is held there.
 * - The row the pointer is over is told to the canvas, which frames its TextDraw.
 * - Over the list is a search. While something is searched for only what is found shows, under the scope each is of, and the list works on that as it does
 *   on all of it: a range is one of what shows, and what is dropped between two rows lands between those two. What is selected stays selected, in view or not,
 *   and the TextDraw that is being renamed shows whether it is found or not. Enter selects the row the keyboard went to.
 *
 * Only the rows in view are rendered, so a document as full as a server holds is as quick as one of ten TextDraws.
 * The list is one stop of the Tab key, and welcomes the shortcuts of the editor: Delete deletes what is selected in it.
 * The keyboard shows on the row it is on, and around the whole list while it is on none.
 * Each project that is open has the list scrolled to where it was left.
 * The field a TextDraw is renamed in lies over its row and beside the list, since an option of a list holds no field.
 *
 * @returns The rendered list, or what stands in for it while the document has no TextDraw
 */
function LayerList(): JSX.Element {
  const textdraws = useSettledDocument(state => state.history.present.state.textdraws);
  const selection = useSettledDocument(state => state.selection);
  const severities = useIssuesStore(state => state.severities);
  const renaming = useLayersStore(state => state.renaming);
  const anchor = useLayersStore(state => state.anchor);
  const active = useLayersStore(state => state.active);
  const roamed = useLayersStore(state => state.roamed);
  const project = useProjectStore(state => state.id);
  const { search, found } = useLayerSearch(textdraws);
  const shown = useMemo(() => found === null || renaming === null || found.has(renaming) ? found : new Set([...found, renaming]), [found, renaming]);
  const rows = useMemo(() => toLayerRows(textdraws, shown), [textdraws, shown]);
  const order = useMemo(() => toLayerOrder(rows), [rows]);
  const selected = useMemo(() => new Set(selection), [selection]);
  const { ref, window, height, reveal, restore } = useVirtualList<HTMLDivElement>(rows.length, LAYER_ROW_HEIGHT);
  const [drag, setDrag] = useState<TNullable<IDrag>>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<TNullable<IPress>>(null);
  const dragRef = useRef<TNullable<IDrag>>(null);
  const pointerRef = useRef<TNullable<number>>(null);
  const revealedRef = useRef<TNullable<string>>(null);
  const keptRef = useRef<TNullable<number>>(null);
  const pointedRef = useRef<TNullable<string>>(null);
  const searchedRef = useRef({ project, search });
  const settled = settleSelection(order, { selection, anchor, active, roamed });
  const current = settled.active;
  const currentIndex = current === null ? -1 : rows.findIndex(row => row.type === "textdraw" && row.textdraw.id === current);
  const renamingIndex = renaming === null ? -1 : rows.findIndex(row => row.type === "textdraw" && row.textdraw.id === renaming);
  const globalHead = rows.findIndex((row, index) => index > 0 && row.type === "group");
  const dragged = useMemo(() => new Set(drag?.ids), [drag]);
  const dragging = drag !== null;

  // The rows in view, under the scope each is of.
  const groups = LAYER_SCOPES.map((scope) => {
    const head = rows.find(row => row.type === "group" && row.scope === scope);
    const items = rows.slice(window.start, window.end).map((row, offset) => ({ row, index: window.start + offset })).filter(({ row }) => (row.type === "group" ? row.scope : row.textdraw.scope) === scope);

    return { scope, count: head?.type === "group" ? head.count : 0, items };
  }).filter(({ items }) => items.length > 0);

  const renamed = renaming === null ? undefined : rows.slice(window.start, window.end).find(row => row.type === "textdraw" && row.textdraw.id === renaming);
  const crossing = drag?.place != null && textdraws.some(textdraw => dragged.has(textdraw.id) && textdraw.scope !== drag.place?.target.scope);

  // Where the list is scrolled to goes with the tab of the project, and is had back in the render that has the rows of that again.
  // The row the keyboard is on is where it was left then, in view or not.
  useLayoutEffect(() => keepWithTab<number>("layers", {
    read: () => ref.current?.scrollTop ?? 0,
    take: (kept) => {
      keptRef.current = kept ?? 0;
    },
  }), [ref]);

  useLayoutEffect(() => {
    if (keptRef.current !== null) {
      restore(keptRef.current);
      keptRef.current = null;
      revealedRef.current = current;
    }
  });

  // The row the keyboard is on is brought into view when it becomes another: after an arrow key, or when what is selected
  // was picked elsewhere, as a new TextDraw is. A row that is in view already moves nothing, and neither does the same row
  // at another place of the list.
  useEffect(() => {
    if (current !== revealedRef.current) {
      revealedRef.current = current;

      if (currentIndex !== -1) {
        reveal(currentIndex);
      }
    }
  }, [current, currentIndex, reveal]);

  // What is found is looked at from the first of it. Once all of the list shows again, so does what is selected.
  // Another project comes with a search of its own, which nobody typed just now.
  useLayoutEffect(() => {
    const searched = searchedRef.current;

    searchedRef.current = { project, search };

    if (search === searched.search || project !== searched.project) {
      return;
    }

    if (search !== "") {
      ref.current?.scrollTo(0, 0);
    }
    else if (currentIndex !== -1) {
      reveal(currentIndex);
    }
  }, [project, search, currentIndex, reveal, ref]);

  // A row can go from under a pointer that rests, as while something is searched for, and nothing tells the canvas then to frame its TextDraw no longer.
  useEffect(() => {
    const { id, hover } = useHoverStore.getState();

    if (pointedRef.current !== null && !order.includes(pointedRef.current)) {
      if (id === pointedRef.current) {
        hover(null);
      }

      pointedRef.current = null;
    }
  }, [order]);

  // A TextDraw is renamed where its row is, which can be out of view.
  useLayoutEffect(() => {
    if (renamingIndex !== -1) {
      reveal(renamingIndex);
    }
  }, [renamingIndex, reveal]);

  /**
   * @description
   * Find where the rows a drag carries would drop
   *
   * @param ids - The ids of the TextDraws that are dragged
   * @param gap - The gap between two rows the pointer is nearest to: the number of rows above it
   * @returns Where they would go, or null when that is nowhere else
   */
  const findPlace = useCallback((ids: ReadonlyArray<string>, gap: number): TNullable<IDropPlace> => {
    return shown === null ? findDropPlace(rows, ids, gap) : findShownDropPlace(textdraws, rows, ids, gap);
  }, [textdraws, rows, shown]);

  /**
   * @description
   * Search the list, or show all of it again
   *
   * @param text - What is searched for, or nothing to show all of the list
   */
  const onSearch = (text: string): void => {
    useLayersStore.getState().search(project, text);
  };

  /**
   * @description
   * Take what a pick leaves selected, and the rows the next pick counts from
   *
   * @param next - What is selected after the pick
   * @param next.selection - The ids of the selected rows
   * @param next.anchor - The id of the row a range is stretched from
   * @param next.active - The id of the row the arrow keys move from
   * @param stays - Whether the keyboard stays on the active row though it is not selected
   */
  const apply = (next: { selection: ReadonlyArray<string>; anchor: TNullable<string>; active: TNullable<string> }, stays: boolean = false): void => {
    useDocumentStore.getState().select(next.selection);
    useLayersStore.getState().track(next.anchor, next.active, stays ? useDocumentStore.getState().selection : null);
  };

  /**
   * @description
   * Pick a row, the way lists select
   *
   * @param id - The id of the TextDraw of the row
   * @param mode - What the keys held with the pick ask for
   */
  const pick = (id: string, mode: IPickMode): void => {
    apply(pickInList(order, settled, id, mode));
  };

  /**
   * @description
   * Take where a drag would drop, or that it is over
   *
   * @param next - The drag as it is now, or null once it is over
   */
  const track = useCallback((next: TNullable<IDrag>): void => {
    const previous = dragRef.current;
    const same = previous?.place?.gap === next?.place?.gap && previous?.place?.target.scope === next?.place?.target.scope && previous?.place?.target.above === next?.place?.target.above;

    dragRef.current = next;

    if (previous === null || next === null || !same) {
      setDrag(next);
    }
  }, []);

  // While rows are dragged, the list scrolls under a pointer that is near its top or its bottom, on every frame,
  // whether the pointer moves or rests there, and the place the rows would drop at follows what scrolls under it.
  useEffect(() => {
    if (!dragging) {
      return;
    }

    let frame = 0;
    let last: TNullable<number> = null;
    let since: TNullable<number> = null;
    let carried = 0;

    /**
     * @description
     * Scroll the list by as much as the time since the last frame asks for, and find the drop place again
     *
     * @param now - When the frame began, in milliseconds
     */
    const step = (now: number): void => {
      const scroller = ref.current;
      const press = pressRef.current;
      const pointer = pointerRef.current;

      if (scroller !== null && press !== null && pointer !== null) {
        const bounds = scroller.getBoundingClientRect();
        const speed = getDragScrollSpeed(pointer, bounds.top, bounds.bottom, since === null ? 0 : now - since);

        // The pixels of a frame are whole: what is left of them is carried to the next, so that a slow scroll still moves.
        carried = speed === 0 ? 0 : carried + speed * (now - (last ?? now)) / 1000;
        since = speed === 0 ? null : since ?? now;

        const pixels = Math.trunc(carried);
        const before = scroller.scrollTop;

        carried -= pixels;
        scroller.scrollTop = before + pixels;

        if (scroller.scrollTop !== before) {
          track({ ids: press.ids, place: findPlace(press.ids, (pointer - bounds.top + scroller.scrollTop) / LAYER_ROW_HEIGHT) });
        }
      }

      last = now;
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);

    return () => cancelAnimationFrame(frame);
  }, [dragging, findPlace, ref, track]);

  /**
   * @description
   * Select the row that is pressed, and remember the press: it becomes a drag if the pointer moves on with the button down.
   * A press on nothing selects nothing, unless it is on the scroll bar. One that opens the menu is left to the menu.
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    const list = event.currentTarget;

    if (event.button !== 0 || asksForMenu(event) || (event.target instanceof Element && event.target.closest(NOT_ROW) !== null)) {
      return;
    }

    // A press on the scroll bar of the list scrolls it, and is no press on the list: what is selected stays selected.
    if (event.target === list && list.clientWidth > 0 && event.clientX - list.getBoundingClientRect().left >= list.clientWidth) {
      return;
    }

    // A field that is being typed in is left first, so that what was typed goes to the TextDraws it was typed for
    // and not to the ones this press selects.
    if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
      document.activeElement.blur();
    }

    const id = findRow(event.target);

    if (id === null) {
      apply({ selection: [], anchor: null, active: null });

      return;
    }

    const mode = { range: event.shiftKey, toggle: event.ctrlKey || event.metaKey };
    const plain = !mode.range && !mode.toggle;
    const deferred = plain && selected.has(id) && selection.length > 1;

    if (!deferred) {
      pick(id, mode);
    }

    pressRef.current = {
      pointer: event.pointerId,
      id,
      ids: plain && selected.has(id) ? order.filter(other => selected.has(other)) : [id],
      x: event.clientX,
      y: event.clientY,
      deferred,
    };
  };

  /**
   * @description
   * Give up on a press whose pointer was taken away, or that ended where nothing told of it
   */
  const onPointerCancel = (): void => {
    pressRef.current = null;
    pointerRef.current = null;
    track(null);
  };

  /**
   * @description
   * Follow the pointer: move the drag on once the press has become one, and remember where the pointer is,
   * for the list to scroll under it while it stays near the top or the bottom.
   * A press is over once the button is up: outside the list, where one that is not a drag yet can end, nothing tells of it.
   *
   * @param event - The pointer moving
   */
  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const press = pressRef.current;
    const scroller = ref.current;

    if (press === null || press.pointer !== event.pointerId || scroller === null) {
      return;
    }

    if ((event.buttons & 1) === 0) {
      onPointerCancel();

      return;
    }

    if (dragRef.current === null && Math.hypot(event.clientX - press.x, event.clientY - press.y) < LAYER_DRAG_SLOP) {
      return;
    }

    const bounds = scroller.getBoundingClientRect();

    if (dragRef.current === null) {
      scroller.setPointerCapture?.(event.pointerId);
    }

    pointerRef.current = event.clientY;
    track({ ids: press.ids, place: findPlace(press.ids, (event.clientY - bounds.top + scroller.scrollTop) / LAYER_ROW_HEIGHT) });
  };

  /**
   * @description
   * End a press: drop what a drag carries where the line shows, as one step,
   * or select alone the row a click was on when the click had kept several selected
   *
   * @param event - The pointer going up
   */
  const onPointerUp = (event: PointerEvent<HTMLDivElement>): void => {
    const press = pressRef.current;
    const dropped = dragRef.current;

    if (press === null || press.pointer !== event.pointerId) {
      return;
    }

    pressRef.current = null;
    pointerRef.current = null;
    track(null);

    if (dropped === null) {
      if (press.deferred) {
        pick(press.id, { range: false, toggle: false });
      }

      return;
    }

    if (dropped.place !== null) {
      const { target } = dropped.place;
      const moves = useDocumentStore.getState().history.present.state.textdraws.some(textdraw => dropped.ids.includes(textdraw.id) && textdraw.scope !== target.scope);
      const label = moves ? `Move to ${SCOPE_TITLES[target.scope].toLowerCase()}` : "Reorder";

      useDocumentStore.getState().change(label, document => moveTextDraws(document, dropped.ids, target));
    }
  };

  /**
   * @description
   * Move through the list with the arrow keys, Home, End and the page keys, add the row the keyboard is on or take it out with the space bar,
   * select it with Enter where it was only gone to, and give a drag up on Escape. For whoever came to the list with a click the space bar is the hand of the canvas, and the arrow keys
   * nudge and resize what is selected, as they do there. While nothing is, there is nothing to nudge, and they begin to go through the list.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const page = Math.max(1, Math.floor((ref.current?.clientHeight ?? 0) / LAYER_ROW_HEIGHT) - 1);
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity, PageDown: page, PageUp: -page };
    const step = steps[event.key];
    const mod = event.ctrlKey || event.metaKey;

    if (isArrow(event) && isPointerWorked() && selection.length > 0) {
      return;
    }

    if (event.key === "Escape" && dragRef.current !== null) {
      event.preventDefault();
      onPointerCancel();
    }
    else if (step !== undefined && !event.altKey && mod && !event.shiftKey) {
      event.preventDefault();
      apply({ ...settled, active: findStep(order, settled, step) }, true);
    }
    else if (step !== undefined && !event.altKey && !mod) {
      event.preventDefault();

      // From here on it is the list that the arrow keys go through, though it was a click that brought the keyboard here.
      if (isPointerWorked()) {
        workKeyboard();
      }

      apply(stepInList(order, settled, step, event.shiftKey));
    }
    else if (event.key === "Enter" && !event.altKey && !mod && !event.shiftKey && currentIndex !== -1 && current !== null && !selected.has(current)) {
      event.preventDefault();
      pick(current, { range: false, toggle: false });
    }
    else if (event.key === " " && !event.altKey && current !== null && isKeyboardWorked()) {
      event.preventDefault();
      event.stopPropagation();
      apply(pickInList(order, settled, current, { range: event.shiftKey, toggle: !event.shiftKey }), true);
    }
  };

  /**
   * @description
   * Show all of the list again where nothing was found, with the keys in the field of the search: the button that was pressed is gone by then
   */
  const onShowAll = (): void => {
    onSearch("");
    useLayersStore.getState().seek();
  };

  /**
   * @description
   * Go on in the list from the field of the search: to the first row there is, or where nothing is searched for to the one the keyboard was on
   *
   * @param picks - Whether the row is selected, and not only gone to
   */
  const onEnter = (picks: boolean): void => {
    const [first] = order;
    const id = found === null && currentIndex !== -1 ? current : first;

    if (id == null) {
      return;
    }

    if (picks) {
      pick(id, { range: false, toggle: false });
    }
    else {
      apply({ ...settled, active: id }, true);
    }

    workKeyboard();
    listRef.current?.focus({ preventScroll: true });
  };

  /**
   * @description
   * Rename the TextDraw whose row is double clicked
   *
   * @param event - The double click
   */
  const onDoubleClick = (event: MouseEvent<HTMLDivElement>): void => {
    const id = findRow(event.target);

    if (id !== null) {
      useLayersStore.getState().rename(id);
    }
  };

  /**
   * @description
   * Make the menu about the row that is right clicked: a row that is not selected is selected alone first.
   * Off any row the menu is about what is selected, and there is no menu when nothing is.
   * Asked for with a key, it opens under the row the keyboard is on.
   *
   * @param event - The right click, before the menu hears of it
   */
  const onContextMenuCapture = (event: MouseEvent<HTMLDivElement>): void => {
    const id = findRow(event.target);
    const bounds = (current === null ? null : document.getElementById(toLayerRowId(current)))?.getBoundingClientRect();

    if (bounds !== undefined && placeMenu(event.nativeEvent, { x: bounds.x + LAYER_ROW_HEIGHT, y: bounds.bottom })) {
      return;
    }

    if (id !== null && !selected.has(id)) {
      pick(id, { range: false, toggle: false });
    }
    else if (id === null && selection.length === 0) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /**
   * @description
   * Tell the canvas which TextDraw the pointer is over in the list
   *
   * @param id - The id of the TextDraw, or null when the pointer is over none
   */
  const point = (id: TNullable<string>): void => {
    pointedRef.current = id;
    useHoverStore.getState().hover(id);
  };

  /**
   * @description
   * Close the field a TextDraw is renamed in. Closed from the keyboard, it hands the focus back to the list.
   *
   * @param left - Whether the field was left for something else
   */
  const onRenamed = useCallback((left: boolean): void => {
    useLayersStore.getState().rename(null);

    if (!left) {
      listRef.current?.focus({ preventScroll: true });
    }
  }, []);

  if (textdraws.length === 0 && search === "") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 px-6 text-center text-xs text-muted-foreground">
        <p className="font-medium text-foreground">No TextDraws yet</p>
        <p>Pick one in the New menu, and draw it on the canvas.</p>
      </div>
    );
  }

  const finder = <LayerSearch search={search} found={found === null ? null : found.size} onSearch={onSearch} onEnter={onEnter} />;

  if (rows.length === 0) {
    return (
      <>
        {finder}

        <div data-slot="layers-unfound" className="flex flex-col items-start gap-2 p-4 text-xs text-pretty text-muted-foreground">
          <p>No layer has that in its name, its text or its kind.</p>
          <Button variant="outline" size="sm" onClick={onShowAll}>Show all</Button>
        </div>
      </>
    );
  }

  return (
    <>
      {finder}

      <ContextMenu>
        <ContextMenuTrigger
          render={(
            <div
              ref={ref}
              data-area-start=""
              data-dragging={drag === null ? undefined : ""}
              className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto data-dragging:cursor-grabbing in-data-keyboard:has-[[role=listbox]:focus:not([aria-activedescendant])]:[outline:2px_solid_var(--ring)] -outline-offset-2"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              onPointerOver={event => point(event.target instanceof Element ? event.target.closest<HTMLElement>(ROW)?.dataset.layer ?? null : null)}
              onPointerLeave={() => point(null)}
              onDoubleClick={onDoubleClick}
              onContextMenuCapture={onContextMenuCapture}
            />
          )}
        >
          <div
            ref={listRef}
            role="listbox"
            aria-label="Layers"
            aria-multiselectable="true"
            aria-activedescendant={current === null || currentIndex === -1 ? undefined : toLayerRowId(current)}
            tabIndex={0}
            data-layer-list=""
            data-shortcuts=""
            className="group/list relative min-h-full outline-none"
            style={{ height }}
            onKeyDown={onKeyDown}
            onFocus={() => currentIndex !== -1 && isKeyboardWorked() && reveal(currentIndex)}
          >
            {groups.map(({ scope, count, items }) => (
              <div key={scope} role="group" aria-label={`${SCOPE_TITLES[scope]}, ${count} of ${SCOPE_LIMITS[scope]}`}>
                {items.map(({ row, index }) => row.type === "group"
                  ? <LayerGroup key="group" scope={row.scope} count={row.count} top={index * LAYER_ROW_HEIGHT} />
                  : (
                      <LayerRow
                        key={row.textdraw.id}
                        textdraw={row.textdraw}
                        top={index * LAYER_ROW_HEIGHT}
                        position={globalHead !== -1 && index > globalHead ? index - 1 : index}
                        count={order.length}
                        selected={selected.has(row.textdraw.id)}
                        active={row.textdraw.id === current}
                        severity={severities.get(row.textdraw.id) ?? null}
                        renaming={row.textdraw.id === renaming}
                        dragged={dragged.has(row.textdraw.id)}
                      />
                    ))}
              </div>
            ))}
          </div>

          {renamed?.type === "textdraw" && (
            <div data-slot="layer-rename" className="absolute inset-x-0 z-10 flex h-7 items-center pr-13.5 pl-12.5 text-xs" style={{ top: rows.indexOf(renamed) * LAYER_ROW_HEIGHT }}>
              <LayerName key={renamed.textdraw.id} id={renamed.textdraw.id} name={renamed.textdraw.name} onClose={onRenamed} />
            </div>
          )}

          {drag?.place != null && (
            <div
              data-drop-line
              className="pointer-events-none absolute inset-x-1 z-10 h-0.5 -translate-y-px rounded-full bg-primary"
              style={{ top: drag.place.gap * LAYER_ROW_HEIGHT }}
            >
              {crossing && (
                <span className="absolute -top-2 right-1 rounded-sm bg-primary-fill px-1 text-[0.6875rem] leading-4 font-medium text-primary-foreground">
                  {`Make ${SCOPE_TITLES[drag.place.target.scope].toLowerCase()}`}
                </span>
              )}
            </div>
          )}
        </ContextMenuTrigger>

        <LayerMenu />
      </ContextMenu>
    </>
  );
}

export default LayerList;
