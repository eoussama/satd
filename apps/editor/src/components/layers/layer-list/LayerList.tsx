import type { TNullable } from "@eoussama/core";
import type { IDocument, IMemberKey, TSeverity } from "@satd/model";
import type { IPoint } from "@satd/viewport";
import type { JSX, KeyboardEvent, MouseEvent, PointerEvent } from "react";

import type { IDropPlace, ILayerListPlace, IListSelection, IPickMode, TLayerRow } from "../../../core/types/layer.type.ts";

import { t } from "@satd/language";
import { EMemberKind, EScope, listGroupsAround, moveMembers } from "@satd/model";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { isField } from "../../../core/commands/shortcut.helper.ts";
import { LAYER_ARROW, LAYER_DRAG_SLOP, LAYER_INDENT, LAYER_INDENT_DEEPEST, LAYER_ROW_HEIGHT } from "../../../core/consts/layers.const.ts";
import { SCOPE_ACTIONS, SCOPE_LIMITS, SCOPE_TITLES } from "../../../core/consts/scope.const.ts";
import { isSameSelection } from "../../../core/document/selection.helper.ts";
import { findAround } from "../../../core/group/inside.helper.ts";
import { withAdded } from "../../../core/group/reach.helper.ts";
import { filterUnits, findHeld, isSameUnit, selectUnits, toPicked, toUnits, toUnitText } from "../../../core/group/unit.helper.ts";
import { openAroundSelection, setRowOpen } from "../../../core/layers/fold.helper.ts";
import { findDropPlace, getDragScrollSpeed } from "../../../core/layers/reorder.helper.ts";
import { getRowIndent, isSameLayer, LAYER_SCOPES, readRowKey, toLayerOrder, toLayerRowId, toLayerRows, toRowUnits, toSelectedRows } from "../../../core/layers/rows.helper.ts";
import { findStep, pickInList, settleSelection, stepInList } from "../../../core/layers/selection.helper.ts";
import { keepWithTab } from "../../../core/tabs/keeper.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { isMirrored, toReadingKey } from "../../../core/utils/direction.ts";
import { isArrow, isKeyboardWorked, isPointerWorked, workKeyboard } from "../../../core/utils/keyboard.ts";
import { holdMenu, placeMenu } from "../../../core/utils/menu.ts";
import { holdPress, isMainPress } from "../../../core/utils/press.ts";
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
import LayerScope from "../layer-scope/LayerScope.tsx";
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
   * The key of the row
   */
  readonly key: string;

  /**
   * @description
   * What a drag would carry: the whole selection when the row is of it, what the row is of alone otherwise
   */
  readonly units: ReadonlyArray<IMemberKey>;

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
   * What is dragged
   */
  readonly units: ReadonlyArray<IMemberKey>;

  /**
   * @description
   * Where they would be dropped now, or null while the pointer is over no place they can go
   */
  readonly place: TNullable<IDropPlace>;
}

/**
 * @description
 * What a row of a TextDraw or of a group is found by from anything inside it
 */
const ROW = "[data-row]";

/**
 * @description
 * What of a row is not the row to the pointer: its marks, and the field its name is typed in
 */
const NOT_ROW = "[data-row-action], input";

/**
 * @description
 * Find the key of the row something is in
 *
 * @param target - What an event happened on
 * @returns The key, or null when it happened on no row, or on a mark or the field of one
 */
function findRow(target: EventTarget): TNullable<string> {
  if (!(target instanceof Element) || target.closest(NOT_ROW) !== null) {
    return null;
  }

  return target.closest<HTMLElement>(ROW)?.dataset.row ?? null;
}

/**
 * @description
 * How far the name of a row is from the left of its icon, in CSS pixels
 */
const LAYER_NAME = 20;

/**
 * @description
 * Check if a drop would give anything it carries the other scope. A group that stands in the scope it is dropped in has nothing changed in it.
 *
 * @param document - The document
 * @param units - What is dragged
 * @param place - Where it would go
 * @returns True if it would, false otherwise
 */
function isCrossing(document: IDocument, units: ReadonlyArray<IMemberKey>, place: IDropPlace): boolean {
  const own = new Map(document.textdraws.map(({ id, scope }) => [id, scope]));

  return filterUnits(document, units, id => own.get(id) === place.target.scope).length < units.length;
}

/**
 * @description
 * Check if two places a drag would drop at are the same one
 *
 * @param first - A place, or null for none
 * @param second - Another one
 * @returns True if they are, false otherwise
 */
function isSamePlace(first: TNullable<IDropPlace>, second: TNullable<IDropPlace>): boolean {
  if (first === null || second === null) {
    return first === second;
  }

  return first.gap === second.gap
    && first.depth === second.depth
    && first.into === second.into
    && first.target.scope === second.target.scope
    && first.target.group === second.target.group
    && isSameUnit(first.target.above, second.target.above);
}

/**
 * @description
 * Find the worst issue of some TextDraws
 *
 * @param ids - The ids of the TextDraws
 * @param severities - The worst severity of each TextDraw that has an issue
 * @returns How much it matters, or null when none of them has one
 */
function findWorst(ids: ReadonlyArray<string>, severities: ReadonlyMap<string, TSeverity>): TNullable<TSeverity> {
  return severities.size === 0 ? null : ids.reduce<TNullable<TSeverity>>((worst, id) => (severities.get(id) ?? -1) > (worst ?? -1) ? severities.get(id) ?? null : worst, null);
}

/**
 * @description
 * The list of layers: the TextDraws of the document as the game stacks them, a player's own over the global ones,
 * and in each scope the one drawn over the others first. A group is one row, with what is in it in rows of their own under it while it is open.
 * One that holds TextDraws of both scopes has a row under each.
 *
 * - A click selects a row. With Shift it stretches the selection from the row clicked before, and with Control or Command
 *   it adds the row or takes it out. The arrow keys, Home, End and the page keys move through the list, and stretch the selection with Shift.
 *   With Control or Command they go to a row and leave the selection as it is, and the space bar adds the row they are on or takes it out.
 *   That is so for whoever came to the list with the keyboard. After a click the arrow keys and the space bar are those of the canvas:
 *   they nudge what was clicked, and pan.
 * - The arrow of a group opens it and closes it. So does the arrow key to the right, which goes to the first row in it once it is open,
 *   and the one to the left, which goes from what is in a group to the row of the group. A group is opened as well when something in it is selected elsewhere.
 * - A double click on a row renames its TextDraw or its group, as F2 does, and a right click opens the menu of what can be done with the selection.
 * - A drag moves the rows it carries, all the selected ones when it starts on one of them, to where the line shows,
 *   as one step: within a group, out of it or into another. The line is indented by the groups it is in, which how far across the pointer is tells
 *   under the last row of a group. Over the middle of a closed group it goes into that, which is framed then.
 *   Dropped in the other scope they take that scope, which the line says before the drop. Escape gives the drag up.
 *   The list scrolls under a drag that is held near its top or its bottom, faster the longer it is held there.
 * - The row the pointer is over is told to the canvas, which frames its TextDraw or its group.
 * - Over the list is a search. While something is searched for only what is found shows, under the scope and in the groups each is of, and the list works on that as it does
 *   on all of it: a range is one of what shows, and what is dropped between two rows lands between those two. What is selected stays selected, in view or not,
 *   and the TextDraw that is being renamed shows whether it is found or not. Enter selects the row the keyboard went to.
 *
 * Only the rows in view are rendered, so a document as full as a server holds is as quick as one of ten TextDraws.
 * The list is one stop of the Tab key, and welcomes the shortcuts of the editor: Delete deletes what is selected in it.
 * The keyboard shows on the row it is on, and around the whole list while it is on none.
 * Each project that is open has the list scrolled to where it was left, also once the half of the panel it is in was collapsed meanwhile.
 * To a screen reader it is a tree, which says how deep each row is and whether a group is open.
 * The field a row is renamed in lies over it and beside the tree, since an item of a tree holds no field.
 *
 * @returns The rendered list, or what stands in for it while the document has no TextDraw
 */
function LayerList(): JSX.Element {
  const design = useSettledDocument(state => state.history.present.state);
  const selection = useSettledDocument(state => state.selection);
  const selectedGroups = useSettledDocument(state => state.selectedGroups);
  const severities = useIssuesStore(state => state.severities);
  const renaming = useLayersStore(state => state.renaming);
  const anchor = useLayersStore(state => state.anchor);
  const active = useLayersStore(state => state.active);
  const roamed = useLayersStore(state => state.roamed);
  const project = useProjectStore(state => state.id);
  const opened = useLayersStore(state => state.opened.get(project));
  const shut = useLayersStore(state => state.shut);
  const { search, found } = useLayerSearch(design);
  const shown = useMemo(() => {
    const unit = renaming === null ? null : readRowKey(renaming);

    if (found === null || unit === null) {
      return found;
    }

    return unit.kind === EMemberKind.GROUP ? { ...found, groups: new Set([...found.groups, unit.id]) } : { ...found, textdraws: new Set([...found.textdraws, unit.id]) };
  }, [found, renaming]);
  const rows = useMemo(() => toLayerRows(design, { found: shown, opened, shut }), [design, shown, opened, shut]);
  const order = useMemo(() => toLayerOrder(rows), [rows]);
  const units = useMemo(() => toUnits(design, { selection, selectedGroups }), [design, selection, selectedGroups]);
  const picked = useMemo(() => toSelectedRows(units, order), [units, order]);
  const selected = useMemo(() => new Set(picked), [picked]);
  const held = useMemo(() => findHeld(design, selectedGroups), [design, selectedGroups]);
  const { ref, window, height, reveal, restore } = useVirtualList<HTMLDivElement>(rows.length, LAYER_ROW_HEIGHT);
  const [drag, setDrag] = useState<TNullable<IDrag>>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<TNullable<IPress>>(null);
  const dragRef = useRef<TNullable<IDrag>>(null);
  const pointerRef = useRef<TNullable<IPoint>>(null);
  const revealedRef = useRef<TNullable<string>>(null);
  const keptRef = useRef<TNullable<ILayerListPlace>>(null);
  const pointedRef = useRef<TNullable<string>>(null);
  const searchedRef = useRef({ project, search });
  const pickedRef = useRef<TNullable<{ readonly project: string; readonly units: typeof units }>>(null);
  const settled = settleSelection(order, { selection: picked, anchor, active, roamed: roamed === selection ? picked : null });
  const current = settled.active;
  const findIndex = (key: TNullable<string>): number => key === null ? -1 : rows.findIndex(row => row.type !== "scope" && row.key === key);
  const currentIndex = findIndex(current);
  const currentRow = rows[currentIndex];
  const renamingIndex = findIndex(renaming);
  const dragged = useMemo(() => new Set(drag?.units.map(toUnitText)), [drag]);
  const dragging = drag !== null;

  // The rows in view, under the scope each is of.
  const scopes = LAYER_SCOPES.map((scope) => {
    const head = rows.find(row => row.type === "scope" && row.scope === scope);
    const items = rows.slice(window.start, window.end).map((row, offset) => ({ row, index: window.start + offset })).filter(({ row }) => row.scope === scope);

    return { scope, count: head?.type === "scope" ? head.count : 0, items };
  }).filter(({ items }) => items.length > 0);

  const renamed = rows.slice(window.start, window.end).find(row => row.type !== "scope" && row.key === renaming);
  const crossing = drag?.place != null && isCrossing(design, drag.units, drag.place);

  // Something that is selected elsewhere shows here, in whatever groups it is. Where the project is another one, it was selected there before,
  // and so it was where the list was only away for a while.
  useLayoutEffect(() => {
    const before = pickedRef.current;

    pickedRef.current = { project, units };

    if (before === null ? useLayersStore.getState().places.get(project)?.selection !== selection : (before.project === project && before.units !== units && !isSameSelection(before.units.map(toUnitText), units.map(toUnitText)))) {
      openAroundSelection();
    }
  }, [project, selection, units]);

  // Where the list is scrolled to goes with the tab of the project, and is had back in the render that has the rows of that again.
  // It is kept as well while the half of the panel the list is in is collapsed, or the panel is closed.
  // The row the keyboard is on is where it was left then, in view or not, unless it became another meanwhile.
  useLayoutEffect(() => {
    const leave = (): ILayerListPlace => {
      const place = { top: ref.current?.scrollTop ?? 0, row: revealedRef.current, selection: useDocumentStore.getState().selection };

      useLayersStore.getState().leave(useProjectStore.getState().id, place);

      return place;
    };

    const stopKeeping = keepWithTab<ILayerListPlace>("layers", {
      read: leave,
      take: (kept) => {
        keptRef.current = kept ?? { top: 0, row: null, selection: [] };
      },
    });

    keptRef.current = useLayersStore.getState().places.get(useProjectStore.getState().id) ?? null;

    return () => {
      stopKeeping();
      leave();
    };
  }, [ref]);

  useLayoutEffect(() => {
    if (keptRef.current !== null) {
      restore(keptRef.current.top);
      revealedRef.current = keptRef.current.row;
      keptRef.current = null;
    }
  });

  // The row the keyboard is on is brought into view when it becomes another: after an arrow key, or when what is selected
  // was picked elsewhere, as a new TextDraw is. A row that is in view already moves nothing, and neither does the same row
  // at another place of the list.
  useEffect(() => {
    if (current !== revealedRef.current && (current === null || currentIndex !== -1)) {
      revealedRef.current = current;

      if (current !== null) {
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
    const { group, hover, id } = useHoverStore.getState();

    if (pointedRef.current !== null && !order.includes(pointedRef.current)) {
      if ([id, group].includes(readRowKey(pointedRef.current).id)) {
        hover(null);
      }

      pointedRef.current = null;
    }
  }, [order]);

  // A name is typed where its row is, which can be out of view.
  useLayoutEffect(() => {
    if (renamingIndex !== -1) {
      reveal(renamingIndex);
    }
  }, [renamingIndex, reveal]);

  /**
   * @description
   * Find where the rows a drag carries would drop
   *
   * @param units - What is dragged
   * @param pointer - Where the pointer is in the window, in CSS pixels
   * @param scroller - What scrolls the list
   * @returns Where it would go, or null when that is nowhere else
   */
  const findPlace = useCallback((units: ReadonlyArray<IMemberKey>, pointer: IPoint, scroller: HTMLElement): TNullable<IDropPlace> => {
    const bounds = scroller.getBoundingClientRect();
    const point = { row: (pointer.y - bounds.top + scroller.scrollTop) / LAYER_ROW_HEIGHT, level: ((isMirrored() ? bounds.right - pointer.x : pointer.x - bounds.left) - LAYER_ARROW) / LAYER_INDENT };

    return findDropPlace(design, rows, units, point, shown !== null);
  }, [design, rows, shown]);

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
   * @param next - The rows that are selected after the pick, that a range is stretched from and that the arrow keys move from
   * @param stays - Whether the keyboard stays on the active row though it is not selected
   * @param added - The key of the row that was added to what was selected, or null when none was: a group around it, or in it, is let go of for it
   */
  const apply = (next: IListSelection, stays: boolean = false, added: TNullable<string> = null): void => {
    if (next.selection !== picked) {
      const rest = toRowUnits(next.selection);

      selectUnits(added === null ? rest : withAdded(design, rest, readRowKey(added)));
    }

    useLayersStore.getState().track(next.anchor, next.active, stays ? useDocumentStore.getState().selection : null);
  };

  /**
   * @description
   * Pick a row, the way lists select
   *
   * @param key - The key of the row
   * @param mode - What the keys held with the pick ask for
   * @param stays - Whether the keyboard stays on the row though it is not selected
   */
  const pick = (key: string, mode: IPickMode, stays: boolean = false): void => {
    const next = pickInList(order, settled, key, mode);

    if (!mode.toggle || mode.range) {
      apply(next, stays);
    }
    else if (selected.has(key)) {
      // A group that is under both scopes is let go of by either of its rows.
      apply({ ...next, selection: picked.filter(row => !isSameLayer(row, key)) }, stays);
    }
    else {
      apply(next, stays, key);
    }
  };

  /**
   * @description
   * Take where a drag would drop, or that it is over
   *
   * @param next - The drag as it is now, or null once it is over
   */
  const track = useCallback((next: TNullable<IDrag>): void => {
    const previous = dragRef.current;
    const same = isSamePlace(previous?.place ?? null, next?.place ?? null);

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
        const speed = getDragScrollSpeed(pointer.y, bounds.top, bounds.bottom, since === null ? 0 : now - since);

        // The pixels of a frame are whole: what is left of them is carried to the next, so that a slow scroll still moves.
        carried = speed === 0 ? 0 : carried + speed * (now - (last ?? now)) / 1000;
        since = speed === 0 ? null : since ?? now;

        const pixels = Math.trunc(carried);
        const before = scroller.scrollTop;

        carried -= pixels;
        scroller.scrollTop = before + pixels;

        if (scroller.scrollTop !== before) {
          track({ units: press.units, place: findPlace(press.units, pointer, scroller) });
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

    if (!isMainPress(event) || (event.target instanceof Element && event.target.closest(NOT_ROW) !== null)) {
      return;
    }

    // A press on the scroll bar of the list scrolls it, and is no press on the list: what is selected stays selected.
    if (event.target === list && list.clientWidth > 0 && (isMirrored() ? list.getBoundingClientRect().right - event.clientX : event.clientX - list.getBoundingClientRect().left) >= list.clientWidth) {
      return;
    }

    // A field that is being typed in is left first, so that what was typed goes to the TextDraws it was typed for
    // and not to the ones this press selects.
    const { activeElement } = document;

    if (activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement) {
      activeElement.blur();
    }

    const key = findRow(event.target);

    if (key === null) {
      apply({ selection: [], anchor: null, active: null });

      return;
    }

    // It is in view where it is pressed, and one that shows in part would be gone from under the pointer, and a double click on the row after it.
    revealedRef.current = key;

    const mode = { range: event.shiftKey, toggle: event.ctrlKey || event.metaKey };
    const plain = !mode.range && !mode.toggle;
    const deferred = plain && selected.has(key) && units.length > 1;

    if (!deferred) {
      pick(key, mode);
    }

    pressRef.current = {
      pointer: event.pointerId,
      key,
      units: plain && selected.has(key) ? units : [readRowKey(key)],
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

    if (dragRef.current === null) {
      scroller.setPointerCapture?.(event.pointerId);
    }

    pointerRef.current = { x: event.clientX, y: event.clientY };
    track({ units: press.units, place: findPlace(press.units, pointerRef.current, scroller) });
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
        pick(press.key, { range: false, toggle: false });
      }

      return;
    }

    if (dropped.place !== null) {
      const { target } = dropped.place;
      const { change, history } = useDocumentStore.getState();
      const { state } = history.present;
      const isRegrouped = dropped.units.some(unit => findAround(state, unit) !== target.group);
      const label = isCrossing(state, dropped.units, dropped.place) ? t(target.scope === EScope.PLAYER ? "layers.moveToPerPlayer" : "layers.moveToGlobal") : !isRegrouped ? t("layers.layerList.reorder") : target.group === null ? t("layers.moveOutOfTheGroup") : t("layers.moveIntoTheGroup");

      change(label, before => moveMembers(before, toPicked(dropped.units), target));
      // What went into a closed group shows where it went.
      openAroundSelection();
    }
  };

  /**
   * @description
   * Do what an arrow key to the side does in any tree: open a group, or go to the first row in it when it is open, and close it,
   * or go to the row of the group around when it is closed or no group
   *
   * @param row - The row the keyboard is on
   * @param isInto - Whether the arrow points into the tree, which is to the right
   */
  const turn = (row: Exclude<TLayerRow, { readonly type: "scope" }>, isInto: boolean): void => {
    const isOpen = row.type === "group" && row.isOpen;
    const next = isInto ? rows[currentIndex + 1] : rows.slice(0, currentIndex).findLast(other => other.type === "group" && other.depth === row.depth - 1);

    if (row.type === "group" && isOpen !== isInto) {
      setRowOpen(row, isInto);
    }
    else if (next !== undefined && next.type !== "scope" && (isOpen || !isInto)) {
      pick(next.key, { range: false, toggle: false });
    }
  };

  /**
   * @description
   * Move through the list with the arrow keys, Home, End and the page keys, open and close a group and go into it and out of it with those to the sides,
   * add the row the keyboard is on or take it out with the space bar,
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

    // The keys with Control or Command pass a name that is typed in the list on their way to the editor, and some of them move the caret in it.
    if (isField(event.target) || (isArrow(event) && isPointerWorked() && selection.length > 0)) {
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
    else if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && !event.altKey && !mod && !event.shiftKey && currentRow !== undefined && currentRow.type !== "scope") {
      event.preventDefault();
      turn(currentRow, toReadingKey(event.key) === "ArrowRight");
    }
    else if (event.key === "Enter" && !event.altKey && !mod && !event.shiftKey && currentIndex !== -1 && current !== null && !selected.has(current)) {
      event.preventDefault();
      pick(current, { range: false, toggle: false });
    }
    else if (event.key === " " && !event.altKey && current !== null && isKeyboardWorked()) {
      event.preventDefault();
      event.stopPropagation();
      pick(current, { range: event.shiftKey, toggle: !event.shiftKey }, true);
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
   * Rename the TextDraw or the group whose row is double clicked
   *
   * @param event - The double click
   */
  const onDoubleClick = (event: MouseEvent<HTMLDivElement>): void => {
    const key = findRow(event.target);

    if (key !== null) {
      useLayersStore.getState().rename(key);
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
    const key = findRow(event.target);
    const bounds = (current === null ? null : document.getElementById(toLayerRowId(current)))?.getBoundingClientRect();

    if (bounds !== undefined && placeMenu(event.nativeEvent, { x: bounds.x + LAYER_ROW_HEIGHT, y: bounds.bottom })) {
      return;
    }

    if (key !== null && !selected.has(key)) {
      pick(key, { range: false, toggle: false });
    }
    else if (key === null && selection.length === 0) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  /**
   * @description
   * Tell the canvas which TextDraw or which group the pointer is over in the list
   *
   * @param key - The key of its row, or null when the pointer is over none
   */
  const point = (key: TNullable<string>): void => {
    const unit = key === null ? null : readRowKey(key);

    pointedRef.current = key;
    useHoverStore.getState().hover(unit?.kind === EMemberKind.TEXTDRAW ? unit.id : null, unit?.kind === EMemberKind.GROUP ? unit.id : null);
  };

  /**
   * @description
   * Close the field a row is renamed in. Closed from the keyboard, it hands the focus back to the list.
   *
   * @param left - Whether the field was left for something else
   */
  const onRenamed = useCallback((left: boolean): void => {
    useLayersStore.getState().rename(null);

    if (!left) {
      listRef.current?.focus({ preventScroll: true });
    }
  }, []);

  if (design.textdraws.length === 0 && search === "") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 px-6 text-center text-xs text-muted-foreground">
        <p className="font-medium text-foreground">{t("layers.noTextdrawsYet")}</p>
        <p>{t("layers.pickOneInTheToolboxAndDraw")}</p>
      </div>
    );
  }

  const finder = <LayerSearch search={search} found={found === null ? null : found.textdraws.size + found.groups.size} onSearch={onSearch} onEnter={onEnter} />;

  if (rows.length === 0) {
    return (
      <>
        {finder}

        <div data-slot="layers-unfound" className="flex flex-col items-start gap-2 p-3 text-xs text-pretty text-muted-foreground">
          <p>{t("layers.noLayerHasThatInItsName")}</p>
          <Button variant="outline" size="sm" onClick={onShowAll}>{t("layers.layerList.showAll")}</Button>
        </div>
      </>
    );
  }

  return (
    <>
      {finder}

      <ContextMenu onOpenChange={holdMenu}>
        <ContextMenuTrigger
          render={(
            <div
              ref={ref}
              data-area-start=""
              tabIndex={-1}
              data-dragging={drag === null ? undefined : ""}
              className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto data-dragging:cursor-grabbing in-data-keyboard:has-[[role=tree]:focus:not([aria-activedescendant])]:[outline:2px_solid_var(--ring)] -outline-offset-2"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerCancel}
              onPointerOver={event => point(event.target instanceof Element ? event.target.closest<HTMLElement>(ROW)?.dataset.row ?? null : null)}
              onPointerLeave={() => point(null)}
              onDoubleClick={onDoubleClick}
              onContextMenuCapture={onContextMenuCapture}
            />
          )}
        >
          <div
            ref={listRef}
            role="tree"
            aria-label={t("layers.layerList.layers")}
            aria-multiselectable="true"
            aria-activedescendant={current === null || currentIndex === -1 ? undefined : toLayerRowId(current)}
            tabIndex={0}
            data-layer-list=""
            data-shortcuts=""
            className="group/list relative min-h-full outline-none"
            style={{ height }}
            // A row can be dragged, so nothing but that comes of a press on one.
            onMouseDown={event => findRow(event.target) !== null && holdPress(event)}
            onKeyDown={onKeyDown}
            onFocus={() => currentIndex !== -1 && isKeyboardWorked() && reveal(currentIndex)}
          >
            {scopes.map(({ scope, count, items }) => (
              <div key={scope} role="group" aria-label={t("layers.layerList.scopetitlesCountOfScopelimits", { scopeTitles: SCOPE_TITLES[scope], count, scopeLimits: SCOPE_LIMITS[scope] })}>
                {items.map(({ row, index }) => {
                  if (row.type === "scope") {
                    return <LayerScope key="scope" scope={row.scope} count={row.count} top={index * LAYER_ROW_HEIGHT} />;
                  }

                  const shared = {
                    top: index * LAYER_ROW_HEIGHT,
                    selected: selected.has(row.key),
                    active: row.key === current,
                    renaming: row.key === renaming,
                    dragged: dragged.has(toUnitText(readRowKey(row.key))),
                  };

                  return row.type === "group"
                    ? (
                        <LayerGroup
                          key={row.key}
                          row={row}
                          within={listGroupsAround(design, row.group.group).some(id => selectedGroups.includes(id))}
                          severity={row.isOpen ? null : findWorst(row.textdraws, severities)}
                          {...shared}
                        />
                      )
                    : (
                        <LayerRow
                          key={row.key}
                          textdraw={row.textdraw}
                          depth={row.depth}
                          position={row.position}
                          count={row.count}
                          within={held.has(row.textdraw.id)}
                          severity={severities.get(row.textdraw.id) ?? null}
                          {...shared}
                        />
                      );
                })}
              </div>
            ))}
          </div>

          {renamed !== undefined && renamed.type !== "scope" && (
            <div
              data-slot="layer-rename"
              className="absolute inset-x-0 z-10 flex h-7 items-center pe-14 text-xs"
              style={{ top: rows.indexOf(renamed) * LAYER_ROW_HEIGHT, paddingInlineStart: getRowIndent(renamed.depth) + LAYER_NAME }}
            >
              <LayerName key={renamed.key} unit={readRowKey(renamed.key)} name={renamed.type === "group" ? renamed.group.name : renamed.textdraw.name} onClose={onRenamed} />
            </div>
          )}

          {drag?.place != null && (
            <div
              data-drop-line=""
              data-drop-into={drag.place.into === null ? undefined : ""}
              className={cn(
                "pointer-events-none absolute end-1 z-10",
                drag.place.into === null ? "-translate-y-px rounded-full border-t-2 border-primary" : "start-1 h-7 rounded-sm outline-2 -outline-offset-2 outline-primary",
              )}
              style={drag.place.into === null
                ? { top: drag.place.gap * LAYER_ROW_HEIGHT, insetInlineStart: LAYER_ARROW + Math.min(drag.place.depth, LAYER_INDENT_DEEPEST) * LAYER_INDENT }
                : { top: (drag.place.gap - 1) * LAYER_ROW_HEIGHT }}
            >
              {crossing && (
                <span className={cn("absolute end-1 rounded-sm bg-primary-fill px-1 text-[0.6875rem] leading-4 font-medium text-primary-foreground", drag.place.into === null ? "-top-2" : "top-1.5")}>
                  {SCOPE_ACTIONS[drag.place.target.scope]}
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
