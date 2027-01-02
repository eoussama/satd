import { THUMBNAIL_MARGIN } from "../consts/sprite.const.ts";



/**
 * @description
 * Do something once an element comes near what shows of the page, as drawing a picture that is far down a list is left until somebody scrolls to it
 *
 * @param element - The element
 * @param act - What to do, once
 * @returns Stops waiting for it
 */
export function onceNear(element: Element, act: () => void): () => void {
  if (typeof IntersectionObserver === "undefined") {
    act();

    return () => undefined;
  }

  const observer = new IntersectionObserver((entries) => {
    if (entries.some(entry => entry.isIntersecting)) {
      observer.disconnect();
      act();
    }
  }, { rootMargin: THUMBNAIL_MARGIN });

  observer.observe(element);

  return () => observer.disconnect();
}
