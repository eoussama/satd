import type { TNullable } from "@eoussama/core";
import type { ComponentType } from "react";

import type { PartError } from "../core/errors/part.error.ts";
import type { IPart } from "../core/types/part.type.ts";

import { useEffect, useState } from "react";



/**
 * @description
 * A part of the editor that shows, and is loaded once it is asked for
 */
export interface ILoadedComponentHook<TProps> {

  /**
   * @description
   * The component, or null while it is not there
   */
  readonly component: TNullable<ComponentType<TProps>>;

  /**
   * @description
   * Why it could not be loaded, or null while it was not tried or is on its way
   */
  readonly error: TNullable<PartError>;

  /**
   * @description
   * Try again to load it
   */
  readonly retry: () => void;
}

/**
 * @description
 * Load a part of the editor the first time it is to show, so that the editor starts without it.
 * One that was loaded by then, as it is a moment after the editor opens, is there with the first render.
 *
 * @param part - The part
 * @returns The part, and what became of loading it
 */
export function useLoadedComponent<TProps>(part: IPart<{ readonly default: ComponentType<TProps> }>): ILoadedComponentHook<TProps> {
  const [component, setComponent] = useState<TNullable<ComponentType<TProps>>>(() => part.get()?.default ?? null);
  const [error, setError] = useState<TNullable<PartError>>(null);
  const [asked, setAsked] = useState(0);
  const isMissing = component === null;

  useEffect(() => {
    if (!isMissing) {
      return;
    }

    let stopped = false;

    void part.load().then(([failure, loaded]) => {
      if (!stopped) {
        setError(failure);
        setComponent(() => loaded?.default ?? null);
      }
    });

    return () => {
      stopped = true;
    };
  }, [isMissing, asked, part]);

  return { component, error, retry: () => setAsked(count => count + 1) };
}
