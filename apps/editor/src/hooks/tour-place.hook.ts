import type { TNullable } from "@eoussama/core";

import type { ITourPlace, ITourStep } from "../core/types/tour.type.ts";

import { useCallback, useLayoutEffect, useState } from "react";
import { findPlace, isSamePlace, revealTargets, watchTargets } from "../core/setup/tour-place.helper.ts";



/**
 * @description
 * Find where a step of the tour is on the page, with what it points at scrolled into view, and follow that wherever it goes for as long as the step shows
 *
 * @param step - The step
 * @param isShown - Whether it shows, which it does not while something lies over the editor
 * @returns The place, or null while the step points at nothing
 */
export function useTourPlace(step: ITourStep, isShown: boolean): TNullable<ITourPlace> {
  const [place, setPlace] = useState<TNullable<ITourPlace>>(null);

  /**
   * @description
   * Take where the step is now, unless it is where it was: then nothing renders
   */
  const look = useCallback((): void => {
    const next = findPlace(step);

    setPlace(last => isSamePlace(last, next) ? last : next);
  }, [step]);

  useLayoutEffect(() => {
    if (!isShown) {
      return;
    }

    revealTargets(step);
    // Where it is can be measured only once the page has it.
    // eslint-disable-next-line react/set-state-in-effect
    look();

    return watchTargets(step, look);
  }, [step, isShown, look]);

  return place;
}
