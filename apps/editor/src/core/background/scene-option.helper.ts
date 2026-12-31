import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { NO_SCENE, SCENES } from "../consts/scene.const.ts";



/**
 * @description
 * List what a new project can be laid over, in the order it is offered: black, and each picture of San Andreas
 *
 * @returns The options, each with the name of its picture as its value, or with what stands for none
 */
export function listSceneOptions(): ReadonlyArray<ISelectOption<string>> {
  return [{ value: NO_SCENE, label: "Black" }, ...SCENES.map(({ name, title }) => ({ value: name, label: title }))];
}
