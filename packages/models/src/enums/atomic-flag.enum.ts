/**
 * @description
 * What the flags of an atomic say
 */
export const EAtomicFlag = {
  /**
   * @description
   * The atomic is tested for collisions
   */
  COLLISION_TEST: 0x01,

  /**
   * @description
   * The atomic is rendered. RenderWare draws a clump by drawing each of its atomics that has this.
   */
  RENDER: 0x04,
} as const;

export type TAtomicFlag = (typeof EAtomicFlag)[keyof typeof EAtomicFlag];
