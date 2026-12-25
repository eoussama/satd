/**
 * @description
 * A bone of a skin, as the list of bones on one of its frames tells it.
 * Its place in the list is its place among the matrices of the skin and among the bone numbers of each vertex.
 */
export interface IBone {

  /**
   * @description
   * The bone number, by which animations and frames name the bone
   */
  readonly id: number;

  /**
   * @description
   * The index the file gives the bone in the hierarchy
   */
  readonly index: number;

  /**
   * @description
   * How the list goes on after the bone, as a set of the bits of EBoneFlag
   */
  readonly flags: number;
}
