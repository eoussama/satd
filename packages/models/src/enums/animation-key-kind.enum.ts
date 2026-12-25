/**
 * @description
 * The kinds of key a track of an animation file can have, as the file numbers them.
 * The game reads no key of a track of any other kind.
 * See "The animation file" in docs/models.md.
 */
export const EAnimationKeyKind = {
  /**
   * @description
   * A rotation and a moment, as floats
   */
  ROTATION: 1,

  /**
   * @description
   * A rotation, a moment and a position, as floats
   */
  ROTATION_POSITION: 2,

  /**
   * @description
   * A rotation and a moment, as whole numbers of 16 bits. Most tracks of the game are of this kind.
   */
  PACKED_ROTATION: 3,

  /**
   * @description
   * A rotation, a moment and a position, as whole numbers of 16 bits
   */
  PACKED_ROTATION_POSITION: 4,
} as const;

export type TAnimationKeyKind = (typeof EAnimationKeyKind)[keyof typeof EAnimationKeyKind];
