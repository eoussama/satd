import type { TNullable } from "@eoussama/core";
import type { ComponentType } from "react";

import { tryCatch } from "@eoussama/core";
import { useEffect, useState } from "react";



/**
 * @description
 * Loads a part of the editor that is not loaded with the rest, such as `() => import("./SheetField.tsx")`.
 * It is a constant of the file that asks for it: what it loaded is kept under it.
 */
type TLoader<TProps> = () => Promise<{ readonly default: ComponentType<TProps> }>;

/**
 * @description
 * A part of the editor that is loaded once it is asked for
 */
export interface ILoadedComponentHook<TProps> {

  /**
   * @description
   * The component, or null while it is not there
   */
  readonly component: TNullable<ComponentType<TProps>>;

  /**
   * @description
   * Whether it could not be loaded, for a want of the network most of the time
   */
  readonly failed: boolean;

  /**
   * @description
   * Try again to load it
   */
  readonly retry: () => void;
}

/**
 * @description
 * What was loaded so far, by what loaded it: a part that shows again shows at once
 */
const loaded = new WeakMap<object, unknown>();

/**
 * @description
 * Load a part of the editor the first time it is to show, so that the editor starts without it
 *
 * @param load - Loads it
 * @param wanted - Whether it is to show, which it is unless told otherwise
 * @returns The part, and what became of loading it
 */
export function useLoadedComponent<TProps>(load: TLoader<TProps>, wanted: boolean = true): ILoadedComponentHook<TProps> {
  const [component, setComponent] = useState<TNullable<ComponentType<TProps>>>(() => (loaded.get(load) ?? null) as TNullable<ComponentType<TProps>>);
  const [asked, setAsked] = useState(0);
  const [failed, setFailed] = useState(false);
  const isMissing = wanted && component === null;

  useEffect(() => {
    if (!isMissing) {
      return;
    }

    let stopped = false;

    void tryCatch<Error, { readonly default: ComponentType<TProps> }>(load).then(([error, part]) => {
      if (part !== null) {
        loaded.set(load, part.default);
      }

      if (!stopped) {
        setFailed(error !== null);
        setComponent(() => part?.default ?? null);
      }
    });

    return () => {
      stopped = true;
    };
  }, [isMissing, asked, load]);

  return { component, failed, retry: () => setAsked(count => count + 1) };
}
