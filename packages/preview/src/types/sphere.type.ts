import type { IVector3 } from "@satd/model";



/**
 * @description
 * The collision sphere a preview is framed by: where its center is, and how large it is
 */
export interface ISphere {

  /**
   * @description
   * The center of the sphere
   */
  readonly center: IVector3;

  /**
   * @description
   * The radius of the sphere
   */
  readonly radius: number;
}
