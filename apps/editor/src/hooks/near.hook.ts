import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import { useEffect, useRef, useState } from "react";



/**
 * @description
 * Tell when an element first comes near what shows of the element it scrolls in, so that what is costly to show of a long list
 * is only made for what is looked at. Once near, an element stays so, however far it is scrolled away.
 * In a browser that cannot tell, every element is near.
 *
 * @param root - Finds the element that scrolls, from the element that is watched
 * @param margin - How far beyond the view near is, as a margin around the element that scrolls
 * @param initially - Whether the element is near from the start, for one that is known to show
 * @returns The ref to give the element, and whether it came near
 */
export function useNear<T extends Element>(root: (element: T) => TNullable<Element>, margin: string, initially: boolean): readonly [ref: RefObject<TNullable<T>>, near: boolean] {
  const ref = useRef<T>(null);
  const rootRef = useRef(root);
  const [near, setNear] = useState(initially || typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const element = ref.current;

    if (near || element === null) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting)) {
        setNear(true);
      }
    }, { root: rootRef.current(element), rootMargin: margin });

    observer.observe(element);

    return () => observer.disconnect();
  }, [near, margin]);

  return [ref, near];
}
