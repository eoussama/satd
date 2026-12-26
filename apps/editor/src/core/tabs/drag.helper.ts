import { useTabsStore } from "../../state/tabs.state.ts";
import { TAB_DRAG_THRESHOLD, TAB_EDGE, TAB_SCROLL_STEP } from "../consts/tab.const.ts";
import { moveTab } from "./going.helper.ts";



/**
 * @description
 * Follow a press of the pointer on a tab, and take the tab along once it moves: the tab stays under the pointer, those it passes make room,
 * and the strip scrolls while it is held at an end. Letting go puts it where it is, and Escape puts it back.
 * Nothing is rendered until then: what moves is moved on the page itself.
 *
 * @param list - The list the tabs are in, one beside the other and all as wide
 * @param scroller - What the list scrolls in
 * @param tab - The tab that is pressed
 * @param press - The press
 */
export function dragTab(list: HTMLElement, scroller: HTMLElement, tab: HTMLElement, press: PointerEvent): void {
  const { pointerId } = press;
  const following = new AbortController();
  const { signal } = following;
  const tabs = Array.from(list.querySelectorAll<HTMLElement>("[data-tab]"));
  const from = tabs.indexOf(tab);
  const { left: start, width } = tab.getBoundingClientRect();
  const grab = press.clientX - start;
  let x = press.clientX;
  let to = from;
  let frame = 0;
  let isDragging = false;

  /**
   * @description
   * Put the tab under the pointer, and the others beside the place it would have
   */
  const place = (): void => {
    const left = Math.min((tabs.length - 1) * width, Math.max(0, x - list.getBoundingClientRect().left - grab));

    to = Math.round(left / width);
    tab.style.transform = `translateX(${left - from * width}px)`;
    tabs.forEach((other, index) => {
      if (other !== tab) {
        other.style.transform = index > from && index <= to ? `translateX(${-width}px)` : index < from && index >= to ? `translateX(${width}px)` : "";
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

    x = event.clientX;

    if (!isDragging && Math.abs(x - press.clientX) >= TAB_DRAG_THRESHOLD) {
      isDragging = true;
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

  // A tab that comes or goes meanwhile leaves the others elsewhere than they were counted.
  signal.addEventListener("abort", useTabsStore.subscribe(({ tabs: now }, { tabs: before }) => {
    if (now.length !== before.length) {
      end(false);
    }
  }));
  window.addEventListener("pointermove", onMove, { signal });
  window.addEventListener("pointerup", onUp, { signal });
  window.addEventListener("pointercancel", () => end(false), { signal });
  window.addEventListener("keydown", onKeyDown, { capture: true, signal });
}
