import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";
import type { RefObject } from "react";

import type { ISheetPickedColor, ISheetProblemLine, ISheetView } from "../core/types/sheet.type.ts";

import { useLayoutEffect, useRef, useState } from "react";
import { attachSheet } from "../core/sheet/view.helper.ts";



/**
 * @description
 * The field of the text of the document, as the component that shows it has it
 */
export interface ISheetFieldHook {

  /**
   * @description
   * The ref to put on the element the field goes in
   */
  readonly ref: RefObject<TNullable<HTMLDivElement>>;

  /**
   * @description
   * What is wrong with the text
   */
  readonly problems: ReadonlyArray<ISheetProblemLine>;

  /**
   * @description
   * The color of the text that is being picked anew, or null while none is
   */
  readonly picked: TNullable<ISheetPickedColor>;

  /**
   * @description
   * Bring what is wrong into view, with the caret on it
   *
   * @param problem - What is wrong
   */
  readonly goTo: (problem: ISheetProblemLine) => void;

  /**
   * @description
   * Write another color in the place of the one that is being picked
   *
   * @param color - The color
   * @param key - What tells the colors that are one step of the history from others
   */
  readonly paint: (color: TColor, key: string) => void;

  /**
   * @description
   * End the picking of a color
   */
  readonly endColor: () => void;
}

/**
 * @description
 * Turn an element into the field the text of the document is shown and typed in. The field draws itself and follows the stores,
 * and the element is rendered once: only what is wrong with the text and the color that is being picked go through React.
 *
 * @returns The field
 */
export function useSheetField(): ISheetFieldHook {
  const ref = useRef<HTMLDivElement>(null);
  const viewRef = useRef<TNullable<ISheetView>>(null);
  const [problems, setProblems] = useState<ReadonlyArray<ISheetProblemLine>>([]);
  const [picked, setPicked] = useState<TNullable<ISheetPickedColor>>(null);

  useLayoutEffect(() => {
    if (ref.current === null) {
      return;
    }

    const view = attachSheet(ref.current, {
      onProblems: found => setProblems(known => known.length === 0 && found.length === 0 ? known : found),
      onColor: setPicked,
    });

    viewRef.current = view;

    return () => {
      viewRef.current = null;
      view.dispose();
    };
  }, []);

  return {
    ref,
    problems,
    picked,
    goTo: problem => viewRef.current?.goTo(problem),
    paint(color, key) {
      setPicked(current => current === null ? null : { ...current, color });
      viewRef.current?.paint(color, key);
    },
    endColor() {
      setPicked(null);
      viewRef.current?.endColor();
    },
  };
}
