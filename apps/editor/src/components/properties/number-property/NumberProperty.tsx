import type { JSX } from "react";

import type { TTextDrawEdit } from "../../../core/properties/edit.helper.ts";
import type { INumberPropertyProps } from "../../../core/types/props/number-property.props.type.ts";

import { changeSelection, toSetEdit, updateSelectionGesture } from "../../../core/properties/edit.helper.ts";
import { getShared } from "../../../core/properties/mixed.helper.ts";
import { holdNumber, stepNumber } from "../../../core/properties/number.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of a number of the selected TextDraws. It shows the number they share, or that they differ,
 * and applies every edit to all of them:
 *
 * - a number that is typed is set on each, as the game holds it, as one step;
 * - a step of an arrow key or of the wheel is added to the number each has, so that numbers that differ stay apart
 *   by as much, and the steps of one burst are one step of the history;
 * - a scrub of the label is one gesture, in which each number is counted from what it was when the scrub began.
 *
 * @param props - The number property props
 * @returns The rendered field
 */
function NumberProperty(props: INumberPropertyProps): JSX.Element {
  const { textdraws, field, hint } = props;
  const { label, title, action, step, min, max, integer, read } = field;

  /**
   * @description
   * Make the change that adds to the number of a TextDraw, within its limits
   *
   * @param delta - How much to add, which is below zero to take away
   * @returns The change
   */
  const add = (delta: number): TTextDrawEdit => textdraw => toSetEdit(field, stepNumber(read(textdraw), delta, field))(textdraw);

  return (
    <NumberField
      label={label}
      title={title}
      hint={hint}
      value={getShared(textdraws, read)}
      step={step}
      min={min}
      max={max}
      integer={integer}
      onSet={value => changeSelection(action, toSetEdit(field, holdNumber(value, field)))}
      onStep={(delta, burst) => changeSelection(action, add(delta), `${title}:${burst}`)}
      onScrubStart={() => useDocumentStore.getState().beginGesture(action)}
      onScrub={delta => updateSelectionGesture(add(delta))}
      onScrubEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default NumberProperty;
