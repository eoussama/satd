import type { RefObject } from "react";

import { useLayoutEffect, useRef } from "react";
import { EHalf } from "../core/enums/half.enum.ts";
import { getPropertiesHeight, isTooLow } from "../core/panel/half.helper.ts";
import { useHalvesStore } from "../state/halves.state.ts";
import { useSettingsStore } from "../state/settings.state.ts";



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

      if (isTooLow(height) && !isTooLow(before) && element.querySelector(`[data-area=${EHalf.LAYERS}]`)?.contains(document.activeElement) === true) {
        give(EHalf.PROPERTIES);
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
