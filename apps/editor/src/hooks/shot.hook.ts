import type { TNullable } from "@eoussama/core";

import type { IShot, IShotInit, IShotView } from "../core/types/shot.type.ts";

import { toError } from "@eoussama/core";
import { useEffect, useState } from "react";
import { takeShot } from "../core/shot/shot.helper.ts";



/**
 * @description
 * What came of a picture that was asked for
 */
interface ITaken {

  /**
   * @description
   * What it was asked for with
   */
  readonly init: IShotInit;

  /**
   * @description
   * The picture, or null when there is none
   */
  readonly shot: TNullable<IShot>;

  /**
   * @description
   * The address of the picture on the page, or null when there is none
   */
  readonly url: TNullable<string>;

  /**
   * @description
   * Why there is none, or null when there is
   */
  readonly failure: TNullable<string>;
}

/**
 * @description
 * Have a picture of the game's screen painted, and painted again when it is asked for with something else.
 * The last picture stays while the next one is painted. A painting that is no longer wanted is stopped in the middle.
 *
 * @param init - What the picture is asked for with, the very same thing for as long as nothing changes, or null while none is wanted
 * @returns The picture, its address on the page, why there is none when there is none, and whether one is being painted
 */
export function useShot(init: TNullable<IShotInit>): IShotView {
  const [taken, setTaken] = useState<TNullable<ITaken>>(null);
  const url = taken?.url ?? null;

  useEffect(() => {
    if (init === null) {
      return;
    }

    const controller = new AbortController();

    takeShot(init, controller.signal).then(
      shot => !controller.signal.aborted && setTaken({ init, shot, url: URL.createObjectURL(shot.file), failure: null }),
      (error: unknown) => !controller.signal.aborted && setTaken({ init, shot: null, url: null, failure: toError(error).message }),
    );

    return () => controller.abort();
  }, [init]);

  // The page lets go of a picture once another takes its place, or nothing shows it anymore.
  useEffect(() => () => {
    if (url !== null) {
      URL.revokeObjectURL(url);
    }
  }, [url]);

  return { shot: taken?.shot ?? null, url, failure: taken?.failure ?? null, painting: init !== null && taken?.init !== init };
}
