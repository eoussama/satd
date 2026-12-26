import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { IScriptFieldView } from "../core/types/script.type.ts";

import { useCallback, useLayoutEffect, useRef } from "react";
import { copyMark } from "../core/code/note.helper.ts";
import { attachScript } from "../core/export/view.helper.ts";
import { useScript } from "./script.hook.ts";



/**
 * @description
 * The field of the exported code, as the component that shows it has it
 */
export interface IScriptFieldHook {

  /**
   * @description
   * The ref to put on the element the field goes in
   */
  readonly ref: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * The ref to put on the icons its marks are copied from
   */
  readonly iconsRef: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * Bring the lines of a TextDraw into view and mark them
   *
   * @param id - The id of the TextDraw
   */
  readonly goTo: (id: string) => void;
}

/**
 * @description
 * Turn an element into the field the exported code shows in, and have the code written for as long as it shows.
 * The field draws itself and follows the store, and the element is rendered once.
 *
 * @param shown - Whether the field shows. One that does not, behind another tab, stays as it is and has nothing written.
 * @param selects - Whether the code and the canvas have one selection
 * @returns The field
 */
export function useScriptField(shown: boolean, selects: boolean): IScriptFieldHook {
  const ref = useRef<HTMLDivElement>(null);
  const iconsRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<TNullable<IScriptFieldView>>(null);

  useLayoutEffect(() => {
    const [parent, icons] = [ref.current, iconsRef.current];

    if (parent === null || icons === null) {
      return;
    }

    const view = attachScript(parent, { selects, drawMark: severity => copyMark(icons, severity) });

    viewRef.current = view;

    return () => {
      viewRef.current = null;
      view.dispose();
    };
  }, [selects]);

  // The field is there before the code is written, and shows it at once.
  useScript(shown);

  return { ref, iconsRef, goTo: useCallback(id => viewRef.current?.goTo(id), []) };
}
