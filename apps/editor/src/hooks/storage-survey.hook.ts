import type { TNullable } from "@eoussama/core";

import type { IStorageSurvey } from "../core/types/cleaning.type.ts";

import { useCallback, useEffect, useState } from "react";
import { surveyStorage } from "../core/cleaning/survey.helper.ts";
import { useGameStore } from "../state/game.state.ts";



/**
 * @description
 * What was found of what the browser keeps, and the way to look again
 */
export interface IStorageSurveyReading {

  /**
   * @description
   * What the browser keeps, or null before it was looked at, and when it cannot be
   */
  readonly survey: TNullable<IStorageSurvey>;

  /**
   * @description
   * Why it cannot be looked at, in words to show a user, or null when it can
   */
  readonly failure: TNullable<string>;

  /**
   * @description
   * Look again, as after something was let go of
   */
  readonly look: () => void;
}

/**
 * @description
 * Look at what the browser keeps of the editor's while something shows it: as it comes to show, once other files of the game are kept,
 * and whenever it is told to. What was found before stays until then.
 *
 * @returns What was found, and the way to look again
 */
export function useStorageSurvey(): IStorageSurveyReading {
  const files = useGameStore(state => state.game?.files);
  const [found, setFound] = useState<Pick<IStorageSurveyReading, "survey" | "failure">>({ survey: null, failure: null });
  const [count, setCount] = useState(0);
  const look = useCallback(() => setCount(before => before + 1), []);

  useEffect(() => {
    let isShown = true;

    void surveyStorage().then(([error, survey]) => {
      if (isShown) {
        setFound({ survey, failure: error?.message ?? null });
      }
    });

    return () => {
      isShown = false;
    };
  }, [files, count]);

  return { ...found, look };
}
