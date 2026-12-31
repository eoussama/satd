import type { RefObject } from "react";

import type { THalf } from "../core/enums/half.enum.ts";

import { useLayoutEffect, useRef } from "react";
import { EHalf } from "../core/enums/half.enum.ts";
import { getOtherHalf, getPropertiesHeight, isTooLow } from "../core/panel/half.helper.ts";
import { holdsFocus } from "../core/utils/focus.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



/**
 * @description
 * Find the half of the side panel that has the focus. The line between the two and the edge of the panel are of neither, whichever they stand in.
 *
 * @param element - What holds the halves
 * @returns The half, or undefined when the focus is on such a line or somewhere else
 */
function findFocused(element: HTMLElement): THalf | undefined {
  return document.activeElement?.matches("[role=separator]") === true
    ? undefined
    : Object.values(EHalf).find(half => holdsFocus(element.querySelector(`[data-area=${half}]`)));
}

/**
 * @description
 * Lay the halves of the side panel out in its height: tell the style sheet how tall the properties are, as `--properties`, in whole pixels,
 * whenever the panel gets another height or is shared otherwise. It is written straight to the element, so nothing renders while the line between the two is dragged.
 * In a panel too low for both, the half that has the focus is the one that stays.
 *
 * @returns The ref for the element that holds the halves
 */
export function useHalfHeights(): RefObject<HTMLDivElement | null> {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;

    if (element === null) {
      return;
    }

    /**
     * @description
     * Write how tall the properties are. A panel that was not measured shares itself by the style sheet.
     */
    const write = (): void => {
      const { height } = useHalvesStore.getState();

      if (height > 0) {
        element.style.setProperty("--properties", `${getPropertiesHeight(useSettingsStore.getState().settings.halves.share, height)}px`);
      }
    };

    /**
     * @description
     * Take note of how tall the panel is, and lay the halves out in it
     */
    const measure = (): void => {
      const { give, height: before, measure: take } = useHalvesStore.getState();
      const height = element.clientHeight;
      const focused = findFocused(element);

      if (isTooLow(height) && !isTooLow(before) && focused !== undefined) {
        give(getOtherHalf(focused));
      }

      take(height);
      write();
    };

    const observer = new ResizeObserver(measure);
    const unsubscribe = useSettingsStore.subscribe(({ settings }, { settings: before }) => settings.halves.share !== before.halves.share && write());

    measure();
    observer.observe(element);

    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, []);

  return ref;
}
