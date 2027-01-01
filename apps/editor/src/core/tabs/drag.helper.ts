import { useTabsStore } from "../../state/tabs.state.ts";
import { TAB_DRAG_THRESHOLD, TAB_EDGE, TAB_SCROLL_STEP } from "../consts/tab.const.ts";
import { getWay, isMirrored } from "../utils/direction.ts";
import { isMainHeld } from "../utils/press.ts";
import { moveTab, readZone } from "./pin.helper.ts";



/**
 * @description
 * Where a tab is in the list, in pixels
 */
interface ISpan {

  /**
   * @description
   * How far the edge it starts at is from that of the list: the left one, or the right one where the editor runs to the left
   */
  readonly left: number;

  /**
   * @description
   * How wide it is
   */
  readonly width: number;
}

/**
 * @description
 * Read where something starts on the page: at its left edge, or at its right one where the editor runs to the left
 *
 * @param element - The element
 * @returns The place, in CSS pixels
 */
function readStart(element: Element): number {
  const { left, right } = element.getBoundingClientRect();

  return isMirrored() ? right : left;
}

/**
 * @description
 * Have the tab under the pointer look pointed at once a drag of another ended over it, until the pointer leaves it.
 * Safari takes a tab the pointer came over with the button down for one that is not, for as long as it stays there: its cross never showed.
 *
 * @param dragged - The tab that was dragged
 * @param x - Where the pointer is, in CSS pixels from the left of the window
 * @param y - How far it is from its top
 */
function pointAt(dragged: HTMLElement, x: number, y: number): void {
  const tab = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-tab]") ?? null;

  if (tab === null || tab === dragged) {
    return;
  }

  const pointing = new AbortController();

  tab.dataset.pointed = "";
  window.addEventListener("pointerout", ({ relatedTarget }) => {
    if (!(relatedTarget instanceof Node && tab.contains(relatedTarget))) {
      delete tab.dataset.pointed;
      pointing.abort();
    }
  }, { signal: pointing.signal });
}

/**
 * @description
 * Follow a press of the pointer on a tab, and take the tab along once it moves: the tab stays under the pointer, those it passes make room,
 * and the strip scrolls while it is held at an end. Letting go puts it where it is, and Escape puts it back.
 * A pinned tab goes among the pinned ones alone, and any other among those behind them.
 * Nothing is rendered until then: what moves is moved on the page itself.
 *
 * @param list - The list the tabs are in, one beside the other, each as wide as its name
 * @param scroller - What the list scrolls in
 * @param tab - The tab that is pressed
 * @param press - The press
 */
export function dragTab(list: HTMLElement, scroller: HTMLElement, tab: HTMLElement, press: PointerEvent): void {
  const { pointerId } = press;
  const following = new AbortController();
  const { signal } = following;
  const [first, last] = readZone(tab.dataset.tab ?? "");
  const way = getWay();
  const grab = way * (press.clientX - readStart(tab));
  let tabs: ReadonlyArray<HTMLElement> = [];
  let spans: ReadonlyArray<ISpan> = [];
  let from = 0;
  let to = 0;
  let x = press.clientX;
  let y = press.clientY;
  let frame = 0;
  let isDragging = false;

  /**
   * @description
   * Take note of where each tab is, once the press has become a drag: the one that is pressed is on by then, and wider for it
   */
  const measure = (): void => {
    const start = readStart(list);

    tabs = Array.from(list.querySelectorAll<HTMLElement>("[data-tab]"));
    spans = tabs.map(other => ({ left: way * (readStart(other) - start), width: other.getBoundingClientRect().width }));
    from = to = tabs.indexOf(tab);
  };

  /**
   * @description
   * Put the tab under the pointer, and the others beside the place it would have
   */
  const place = (): void => {
    const own = spans[from];
    const [low, high] = [spans[first], spans[last]];

    if (own === undefined || low === undefined || high === undefined) {
      return;
    }

    const left = Math.min(high.left + high.width - own.width, Math.max(low.left, way * (x - readStart(list)) - grab));

    // It passes another one once it covers half of it.
    const isPassed = ({ left: start, width }: ISpan, index: number): boolean => index > from ? left + own.width > start + width / 2 : left < start + width / 2;

    const passed = spans.map((span, index) => index !== from && index >= first && index <= last && isPassed(span, index));

    to = from + passed.reduce((sum, isOver, index) => sum + (isOver ? Math.sign(index - from) : 0), 0);
    tab.style.transform = `translateX(${way * (left - own.left)}px)`;
    tabs.forEach((other, index) => {
      if (other !== tab) {
        other.style.transform = passed[index] === true ? `translateX(${way * (index > from ? -own.width : own.width)}px)` : "";
      }
    });
  };

  /**
   * @description
   * Scroll the strip for as long as the tab is held at an end of it
   */
  const scroll = (): void => {
    const { left, right } = scroller.getBoundingClientRect();
    const step = x < left + TAB_EDGE ? -TAB_SCROLL_STEP : x > right - TAB_EDGE ? TAB_SCROLL_STEP : 0;

    if (step !== 0) {
      scroller.scrollLeft += step;
      place();
    }

    frame = requestAnimationFrame(scroll);
  };

  /**
   * @description
   * Let go of the tab
   *
   * @param isKept - Whether it stays where it is, or goes back
   */
  const end = (isKept: boolean): void => {
    const id = tab.dataset.tab ?? "";

    cancelAnimationFrame(frame);
    following.abort();
    delete list.dataset.dragging;
    delete tab.dataset.dragged;
    tabs.forEach(other => other.style.removeProperty("transform"));

    if (isDragging && isKept && to !== from) {
      moveTab(id, to);
    }

    // Each tab is where it stays by then.
    if (isDragging) {
      requestAnimationFrame(() => pointAt(tab, x, y));
    }
  };

  /**
   * @description
   * Follow the pointer
   *
   * @param event - The pointer moving
   */
  const onMove = (event: PointerEvent): void => {
    if (event.pointerId !== pointerId) {
      return;
    }

    // It was let go of where the page could not hear of it, and stays where it was then.
    if (!isMainHeld(event)) {
      end(true);

      return;
    }

    x = event.clientX;
    y = event.clientY;

    if (!isDragging && Math.abs(x - press.clientX) >= TAB_DRAG_THRESHOLD) {
      isDragging = true;
      measure();
      list.dataset.dragging = "";
      tab.dataset.dragged = "";
      frame = requestAnimationFrame(scroll);
    }

    if (isDragging) {
      place();
    }
  };

  /**
   * @description
   * Put the tab where it is let go of
   *
   * @param event - The pointer going up
   */
  const onUp = (event: PointerEvent): void => {
    if (event.pointerId === pointerId) {
      end(true);
    }
  };

  /**
   * @description
   * Put the tab back on Escape, which nothing else hears of then
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (isDragging && event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      end(false);
    }
  };

  /**
   * @description
   * Keep a menu from opening while the tab goes with the pointer, which it would take
   *
   * @param event - What asked for it, before anything else hears of it
   */
  const onContextMenu = (event: MouseEvent): void => {
    if (isDragging) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  };

  // A tab that comes, goes, or is put elsewhere by a shortcut meanwhile leaves the others elsewhere than they were counted.
  signal.addEventListener("abort", useTabsStore.subscribe(({ tabs: now }, { tabs: before }) => {
    if (now.length !== before.length || now.some(({ id }, index) => id !== before[index]?.id)) {
      end(false);
    }
  }));
  window.addEventListener("pointermove", onMove, { signal });
  window.addEventListener("pointerup", onUp, { signal });
  window.addEventListener("pointercancel", () => end(false), { signal });
  window.addEventListener("keydown", onKeyDown, { capture: true, signal });
  window.addEventListener("contextmenu", onContextMenu, { capture: true, signal });
}
