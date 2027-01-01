import type { IPieceColorSetting } from "@satd/model";
import type { JSX } from "react";

import type { IPiecePropertyProps } from "../../../core/types/props/piece-property.props.type.ts";

import { toPieceFollowing } from "../../../core/piece/color.helper.ts";
import { changePieces, getSharedNumber, updatePieces } from "../../../core/piece/value.helper.ts";
import { toPieceGoal } from "../../../core/sample/give.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";



/**
 * @description
 * The field of a color that is set on what is ready-made. It shows the color they share, or that they differ, and gives every one of them the color that is set:
 * typed, picked in one go or taken from the canvas as one step, and dragged over the picker as one gesture. A color of a palette goes to them in the same way,
 * and they follow it from then on.
 *
 * @param props - What is selected, and the setting
 * @returns The rendered field
 */
function PieceColor(props: IPiecePropertyProps<IPieceColorSetting>): JSX.Element {
  const { pieces, field } = props;
  const { action, setting, title } = field;

  return (
    <ColorField
      title={title}
      value={getSharedNumber(pieces, setting.key)}
      following={toPieceFollowing(pieces, field)}
      isStep
      toGoal={back => toPieceGoal(field, back)}
      onSet={color => changePieces(field, () => color)}
      onDragStart={() => useDocumentStore.getState().beginGesture(action)}
      onDrag={color => updatePieces(field, () => color)}
      onDragEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default PieceColor;
