import type { IRect, ISize } from "@satd/viewport";



/**
 * @description
 * Find the part of a picture that covers a screen of another shape whole, with nothing stretched: the middle of it, with what is over cut off
 *
 * @param picture - How large the picture is
 * @param screen - How large the screen is
 * @returns The part of the picture, in its pixels
 */
export function getCover(picture: ISize, screen: ISize): IRect {
  const scale = Math.max(screen.width / picture.width, screen.height / picture.height);
  const [width, height] = [screen.width / scale, screen.height / scale];

  return { x: (picture.width - width) / 2, y: (picture.height - height) / 2, width, height };
}
