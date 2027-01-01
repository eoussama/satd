import type { ITextDraw } from "@satd/model";

import { EColorField, ESettingField, isSameNamed } from "@satd/model";



/**
 * @description
 * Check if two TextDraws have the same value in every field, their ids, their names, what their colors follow, which settings they take and what they are of a prefab included
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if nothing tells one from the other, false otherwise
 */
export function isSameTextDraw(first: ITextDraw, second: ITextDraw): boolean {
  return first === second || (first.id === second.id && first.name === second.name && first.group === second.group && isSamePart(first, second) && isAlike(first, second) && isFollowingAlike(first, second) && isTakingAlike(first, second));
}

/**
 * @description
 * Check if the colors of two TextDraws follow the same ones, whatever numbers they have
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if each follows what the other does, or both are free, false otherwise
 */
export function isFollowingAlike(first: ITextDraw, second: ITextDraw): boolean {
  return first.named === second.named || Object.values(EColorField).every(field => isSameNamed(first.named?.[field], second.named?.[field]));
}

/**
 * @description
 * Check if two TextDraws take the same settings of a prefab
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if each takes what the other does, or both take none, false otherwise
 */
export function isTakingAlike(first: ITextDraw, second: ITextDraw): boolean {
  return first.settings === second.settings || Object.values(ESettingField).every(field => first.settings?.[field] === second.settings?.[field]);
}

/**
 * @description
 * Check if two TextDraws are the same part of a prefab, with the same of them their own
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if they are, or neither is a part of any, false otherwise
 */
export function isSamePart(first: ITextDraw, second: ITextDraw): boolean {
  const [own, other] = [first.own ?? [], second.own ?? []];

  return first.part === second.part && own.length === other.length && own.every((field, index) => field === other[index]);
}

/**
 * @description
 * Check if two TextDraws have the same value in every field but what they are told apart by, their ids and their names, the group they are in
 * and what they are of a prefab
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if a player would see and click the same thing, false otherwise
 */
export function isAlike(first: ITextDraw, second: ITextDraw): boolean {
  const [preview, other] = [first.preview, second.preview];

  return first.scope === second.scope
    && first.text === second.text
    && first.position.x === second.position.x
    && first.position.y === second.position.y
    && first.letterSize.x === second.letterSize.x
    && first.letterSize.y === second.letterSize.y
    && first.textSize.x === second.textSize.x
    && first.textSize.y === second.textSize.y
    && first.alignment === second.alignment
    && first.color === second.color
    && first.useBox === second.useBox
    && first.boxColor === second.boxColor
    && first.shadow === second.shadow
    && first.outline === second.outline
    && first.backgroundColor === second.backgroundColor
    && first.font === second.font
    && first.proportional === second.proportional
    && first.selectable === second.selectable
    && preview.model === other.model
    && preview.zoom === other.zoom
    && preview.rotation.x === other.rotation.x
    && preview.rotation.y === other.rotation.y
    && preview.rotation.z === other.rotation.z
    && preview.vehicleColors[0] === other.vehicleColors[0]
    && preview.vehicleColors[1] === other.vehicleColors[1];
}
