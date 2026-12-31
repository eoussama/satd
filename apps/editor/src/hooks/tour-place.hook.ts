import type { TNullable } from "@eoussama/core";

import type { ITourPlace, ITourStep } from "../core/types/tour.type.ts";

import { useLayoutEffect, useState } from "react";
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

  useLayoutEffect(() => {
    if (!isShown) {
      return;
    }

    const look = (): void => {
      const next = findPlace(step);

      setPlace(last => isSamePlace(last, next) ? last : next);
    };

    revealTargets(step);
    look();

    return watchTargets(step, look);
  }, [step, isShown]);

  return place;
}
