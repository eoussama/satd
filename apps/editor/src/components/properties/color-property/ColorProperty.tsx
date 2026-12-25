import type { JSX } from "react";

import type { IColorPropertyProps } from "../../../core/types/props/color-property.props.type.ts";

import { changeSelection, toSetEdit, updateSelectionGesture } from "../../../core/properties/edit.helper.ts";
import { getShared } from "../../../core/properties/mixed.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";



/**
 * @description
 * The field of a color of the selected TextDraws. It shows the color they share, or that they differ,
 * and gives every one of them the color that is set: typed or picked in one go as one step,
 * and dragged over the picker as one gesture.
 *
 * @param props - The color property props
 * @returns The rendered field
 */
function ColorProperty(props: IColorPropertyProps): JSX.Element {
  const { textdraws, field, asks } = props;
  const { title, action, read } = field;

  return (
    <ColorField
      title={title}
      asks={asks}
      value={getShared(textdraws, read)}
      onSet={color => changeSelection(action, toSetEdit(field, color))}
      onDragStart={() => useDocumentStore.getState().beginGesture(action)}
      onDrag={color => updateSelectionGesture(toSetEdit(field, color))}
      onDragEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
    />
  );
}

export default ColorProperty;
