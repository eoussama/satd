/**
 * @description
 * What the game knows of a frame of a vehicle beside its name, from the list of frames it keeps for the kind:
 * which side of the vehicle the frame is on, which says how far its atomics face away from the camera,
 * and how they are treated when they do.
 * See "Far and near" and "Alpha" in docs/models.md.
 */
export const EPartFlag = {
  FRONT: 1,
  REAR: 2,
  LEFT: 4,
  RIGHT: 8,
  TOP: 16,
  FRONT_DOOR: 32,
  REAR_DOOR: 64,
  FLAT: 128,
  KEPT: 256,
  GLASS: 512,
} as const;

export type TPartFlag = (typeof EPartFlag)[keyof typeof EPartFlag];
