import type { TNullable } from "@eoussama/core";

import type { IBackdropPicture } from "../background.type.ts";



/**
 * @description
 * The state of the picture the project being edited is laid over: the picture as the browser decoded it,
 * ready to be drawn. It is of the project that is open, and is read from the browser when the project is.
 */
export interface IPictureState {

  /**
   * @description
   * The picture, or null while the project has none or it has not been read yet
   */
  picture: TNullable<IBackdropPicture>;

  /**
   * @description
   * Take the picture the project is laid over from now on, or that it has none
   *
   * @param picture - The picture, or null
   */
  show: (picture: TNullable<IBackdropPicture>) => void;
}
