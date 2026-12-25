/**
 * @description
 * What the flags of a bone say about its place in the tree of the bones, which is written out in one line.
 * They say how to walk the list: which bone the next one hangs on.
 */
export const EBoneFlag = {
  /**
   * @description
   * The bone has no children: after it, the walk goes back to the parent that was last kept
   */
  NO_CHILDREN: 1,

  /**
   * @description
   * The bone has a brother that comes later: the walk keeps its parent before it goes on
   */
  HAS_SIBLING: 2,
} as const;

export type TBoneFlag = (typeof EBoneFlag)[keyof typeof EBoneFlag];
