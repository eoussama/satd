import type { JSX } from "react";

import type { TTextDrawEdit } from "../../../core/properties/edit.helper.ts";
import type { TShared } from "../../../core/properties/mixed.helper.ts";
import type { INumberPropertyProps } from "../../../core/types/props/number-property.props.type.ts";

import { useCallback } from "react";
import { getSelectedTextDraws } from "../../../core/document/selection.helper.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { holdNumber, stepNumber } from "../../../core/properties/number.helper.ts";
import { changeField, getSharedField, updateFieldGesture } from "../../../core/properties/readers.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { followDrag } from "../../../state/stores.helper.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of a number of the selected TextDraws, of those the game reads it for. It shows the number they share, or that they differ,
 * and applies every edit to all of them:
 *
 * - a number that is typed is set on each, as the game holds it, as one step;
 * - a step of an arrow key or of the wheel is added to the number each has, so that numbers that differ stay apart
 *   by as much, and the steps of one burst are one step of the history;
 * - a scrub of the label is one gesture, in which each number is counted from what it was when the scrub began.
 *
 * While the TextDraws are dragged on the canvas it goes along with the drag, without rendering.
 *
 * @param props - The number property props
 * @returns The rendered field
 */
function NumberProperty(props: INumberPropertyProps): JSX.Element {
  const { textdraws, field, label = field.label, title = field.title, hint } = props;
  const { action, step, min, max, integer, read } = field;

  const follow = useCallback((show: (value: TShared<number>) => void) => {
    return followDrag(state => show(getSharedField(getSelectedTextDraws(state), field)));
  }, [field]);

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
      value={getSharedField(textdraws, field)}
      follow={follow}
      step={step}
      min={min}
      max={max}
      integer={integer}
      onSet={value => changeField(field, toSetEdit(field, holdNumber(value, field)))}
      onStep={(delta, burst) => changeField(field, add(delta), `${field.title}:${burst}`)}
      onScrubStart={() => useDocumentStore.getState().beginGesture(action)}
      onScrub={delta => updateFieldGesture(field, add(delta))}
      onScrubEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default NumberProperty;
