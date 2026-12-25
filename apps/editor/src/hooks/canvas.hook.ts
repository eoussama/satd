import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import { useLayoutEffect, useRef } from "react";
import { trackHover } from "../core/stage/hover.helper.ts";
import { attachNavigation } from "../core/stage/navigation.helper.ts";
import { createRenderer } from "../core/stage/renderer.helper.ts";



/**
 * @description
 * Turn an element into the canvas of the editor: the stage that shows the document and is panned and zoomed.
 * The hook owns the renderer, which puts its canvases in the element and draws them from the stores by itself,
 * the navigation, which listens to the wheel, the pointer and the keys over it,
 * and the hover, which tells of the TextDraw the pointer is over.
 * None goes through a render of a component: the element is rendered once, and is drawn on from then on.
 * All start before the editor is first painted, so the stage never shows empty.
 *
 * @returns The ref to put on the element that is to be the stage
 */
export function useCanvas<T extends HTMLElement>(): RefObject<TNullable<T>> {
  const ref = useRef<T>(null);

  useLayoutEffect(() => {
    const container = ref.current;

    if (container === null) {
      return;
    }

    const renderer = createRenderer(container);
    const detach = attachNavigation(container);
    const untrack = trackHover();

    return () => {
      untrack();
      detach();
      renderer.dispose();
    };
  }, []);

  return ref;
}
