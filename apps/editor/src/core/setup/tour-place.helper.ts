import type { TNullable } from "@eoussama/core";
import type { IRect } from "@satd/viewport";

import type { ITourPlace, ITourPointer, ITourStep } from "../types/tour.type.ts";

import { useSettingsStore } from "../../state/settings.state.ts";



/**
 * @description
 * The part of the editor something is in. The bars and the toolbox are parts that scroll, and cut what is out of them.
 */
const AREA = "[data-area]";

/**
 * @description
 * Find what a step of the tour points at, in view or not
 *
 * @param pointer - What it points at
 * @returns The elements
 */
function findTargets(pointer: ITourPointer): ReadonlyArray<HTMLElement> {
  return Array.from(document.querySelectorAll<HTMLElement>(`[data-tour="${pointer.target}"]`));
}

/**
 * @description
 * Measure the frame around what a step points at: around all of it that is in view, and no further than the part of the editor it is in and the window go
 *
 * @param pointer - What it points at
 * @returns The frame, or null while none of it is in view
 */
function measureFrame(pointer: ITourPointer): TNullable<IRect> {
  const edges = findTargets(pointer).flatMap((target) => {
    const bounds = [target, target.closest(AREA)].flatMap(element => element === null ? [] : [element.getBoundingClientRect()]);
    const left = Math.max(0, ...bounds.map(bound => bound.left));
    const top = Math.max(0, ...bounds.map(bound => bound.top));
    const right = Math.min(window.innerWidth, ...bounds.map(bound => bound.right));
    const bottom = Math.min(window.innerHeight, ...bounds.map(bound => bound.bottom));

    return right > left && bottom > top ? [{ left, top, right, bottom }] : [];
  });

  if (edges.length === 0) {
    return null;
  }

  const [x, y] = [Math.min(...edges.map(edge => edge.left)), Math.min(...edges.map(edge => edge.top))];

  return { x, y, width: Math.max(...edges.map(edge => edge.right)) - x, height: Math.max(...edges.map(edge => edge.bottom)) - y };
}

/**
 * @description
 * Find where a step of the tour is on the page: at what it points at, or at what it points at otherwise while none of that is in view
 *
 * @param step - The step
 * @returns The place, or null while there is neither
 */
export function findPlace(step: ITourStep): TNullable<ITourPlace> {
  for (const pointer of step.otherwise === undefined ? [step] : [step, step.otherwise]) {
    const frame = measureFrame(pointer);

    if (frame !== null) {
      return { pointer, frame };
    }
  }

  return null;
}

/**
 * @description
 * Check if two places of a step are the same, to the part of a pixel
 *
 * @param first - A place, or null for none
 * @param second - Another, or null for none
 * @returns True if they are, false otherwise
 */
export function isSamePlace(first: TNullable<ITourPlace>, second: TNullable<ITourPlace>): boolean {
  if (first === null || second === null) {
    return first === second;
  }

  const [{ frame: one }, { frame: other }] = [first, second];

  return first.pointer === second.pointer && one.x === other.x && one.y === other.y && one.width === other.width && one.height === other.height;
}

/**
 * @description
 * Scroll what a step points at into view, in a bar or a toolbox that has no room for all it holds: that itself, or what it points at otherwise where the page has none of it
 *
 * @param step - The step
 */
export function revealTargets(step: ITourStep): void {
  const targets = findTargets(step);

  (targets.length === 0 && step.otherwise !== undefined ? findTargets(step.otherwise) : targets).forEach(target => target.scrollIntoView({ block: "nearest", inline: "nearest" }));
}

/**
 * @description
 * List what is watched for its size to follow what a step points at: that itself with all that stands beside it, and each part of the editor.
 * Some of it can be new to the page since it was listed last, as a panel that was opened is.
 *
 * @param step - The step
 * @returns The elements
 */
function listWatched(step: ITourStep): ReadonlyArray<Element> {
  const targets = [step, ...step.otherwise === undefined ? [] : [step.otherwise]].flatMap(findTargets);

  return [...document.querySelectorAll(AREA), ...targets.flatMap(target => [target, ...target.parentElement?.children ?? []])];
}

/**
 * @description
 * Hear of whatever can move what a step points at: the window that is resized, a bar that is scrolled, a panel that is opened, closed or dragged,
 * and what stands beside it that gets wider. It is told in the next frame, once however much there was, since what is measured in the middle of that is measured again right after.
 *
 * @param step - The step
 * @param onMove - Called after each such change
 * @returns Stops the listening
 */
export function watchTargets(step: ITourStep, onMove: () => void): () => void {
  const seen = new Set<Element>();
  let frame = 0;

  /**
   * @description
   * Tell of it in the next frame, and watch what is new by then
   */
  const ask = (): void => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      watch(listWatched(step));
      onMove();
    });
  };

  const observer = new ResizeObserver(ask);
  const unsubscribe = useSettingsStore.subscribe(ask);

  /**
   * @description
   * Watch how large elements are, each once: one that is watched anew tells of itself right away
   *
   * @param elements - The elements
   */
  function watch(elements: ReadonlyArray<Element>): void {
    for (const element of elements) {
      if (!seen.has(element)) {
        seen.add(element);
        observer.observe(element);
      }
    }
  }

  watch(listWatched(step));
  window.addEventListener("resize", ask);
  window.addEventListener("scroll", ask, true);

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    unsubscribe();
    window.removeEventListener("resize", ask);
    window.removeEventListener("scroll", ask, true);
  };
}
