import type { IPieceChoiceSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { changePieces, getChoiceTitle, getSharedValue, updatePieces } from "../../../core/piece/value.helper.ts";
import { isMixed, MIXED } from "../../../core/properties/mixed.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import SteppedSlider from "../../generic/stepped-slider/SteppedSlider.tsx";



/**
 * @description
 * How many dots a ring is made of, from a few to a ring without gaps, as a slider with a stop for each number there is.
 * A drag is one step of the history, and so is each press of a key.
 *
 * @param props - What is selected, and the setting
 * @returns The rendered slider
 */
function PieceDots(props: IPiecePropertyProps<IPieceChoiceSetting>): JSX.Element {
  const { pieces, field, disabled } = props;
  const { action, setting: { choices, key }, title } = field;
  const value = getSharedValue(pieces, key);

  /**
   * @description
   * Read the value of a stop
   *
   * @param stop - The stop
   * @returns The value
   */
  const at = (stop: number): number | string => choices[stop] ?? choices[0] ?? "";

  return (
    <SteppedSlider
      title={title}
      stops={choices.map(getChoiceTitle)}
      value={isMixed(value) ? MIXED : choices.indexOf(value)}
      disabled={disabled}
      onSet={stop => changePieces(field, () => at(stop))}
      onDragStart={() => useDocumentStore.getState().beginGesture(action)}
      onDrag={stop => updatePieces(field, () => at(stop))}
      onDragEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default PieceDots;
