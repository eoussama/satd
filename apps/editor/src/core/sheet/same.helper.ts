import type { ITextDraw } from "@satd/model";



/**
 * @description
 * Check if two TextDraws have the same value in every field, their ids and their names included
 *
 * @param first - A TextDraw
 * @param second - Another TextDraw
 * @returns True if nothing tells one from the other, false otherwise
 */
export function isSameTextDraw(first: ITextDraw, second: ITextDraw): boolean {
  return first === second || (first.id === second.id && first.name === second.name && first.group === second.group && isAlike(first, second));
}

/**
 * @description
 * Check if two TextDraws have the same value in every field but what they are told apart by, their ids and their names, and the group they are in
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
