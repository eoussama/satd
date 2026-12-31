import type { IPieceNumberSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { changePieces, getPieceLimits, getSharedNumber, toStepped, updatePieces } from "../../../core/piece/value.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of a number that is set on what is ready-made. It shows the number they share, or that they differ, and applies every edit to all of them,
 * as the number of a TextDraw does: what is typed is one step, a burst of the arrow keys is one, and so is a scrub.
 *
 * @param props - What is selected, and the setting
 * @returns The rendered field
 */
function PieceNumber(props: IPiecePropertyProps<IPieceNumberSetting>): JSX.Element {
  const { pieces, field } = props;
  const { action, hint, label, setting, title } = field;

  return (
    <NumberField
      label={label}
      title={title}
      hint={hint === "" ? undefined : hint}
      value={getSharedNumber(pieces, setting.key)}
      step={setting.step}
      {...getPieceLimits(setting)}
      onSet={value => changePieces(field, () => value)}
      onStep={(delta, burst) => changePieces(field, toStepped(setting, delta), `${title}:${burst}`)}
      onScrubStart={() => useDocumentStore.getState().beginGesture(action)}
      onScrub={delta => updatePieces(field, toStepped(setting, delta))}
      onScrubEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default PieceNumber;
