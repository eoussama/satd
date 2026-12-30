import type { IFrameField, TFrameKey } from "../types/frame-field.type.ts";



/**
 * @description
 * What a group is called that nobody named, and what the name of a new one starts with. A number follows it, the first one that no group has.
 */
export const GROUP_NAME_STEM = "Group";

/**
 * @description
 * The numbers of the frame around a group, by which all that is in it is moved and scaled
 */
export const FRAME_FIELDS: Readonly<Record<TFrameKey, IFrameField>> = {
  x: { key: "x", label: "X", title: "Position X", hint: "Where what the game draws of the group starts, from the left of the screen. All of the group moves with it.", action: "Move" },
  y: { key: "y", label: "Y", title: "Position Y", hint: "Where what the game draws of the group starts, from the top of the screen. All of the group moves with it.", action: "Move" },
  width: { key: "width", label: "W", title: "Size, width", hint: "How wide what the game draws of the group is. All of the group is scaled with it, its letters as well.", action: "Resize", min: 1 },
  height: { key: "height", label: "H", title: "Size, height", hint: "How high what the game draws of the group is. All of the group is scaled with it, its letters as well.", action: "Resize", min: 1 },
};
