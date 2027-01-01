import type { JSX } from "react";

import type { IColorPropertyProps } from "../../../core/types/props/color-property.props.type.ts";

import { toFieldFollowing } from "../../../core/palette/field.helper.ts";
import { listPlaces } from "../../../core/prefab/setting.helper.ts";
import { toSetEdit } from "../../../core/properties/edit.helper.ts";
import { changeField, getSharedField, listReaders, updateFieldGesture } from "../../../core/properties/readers.helper.ts";
import { toFieldGoal } from "../../../core/sample/give.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import PrefabSettingButton from "../../prefabs/prefab-setting-button/PrefabSettingButton.tsx";



/**
 * @description
 * The field of a color of the selected TextDraws, of those the game reads it for. It shows the color they share, or that they differ,
 * and gives every one of them the color that is set: typed, picked in one go or taken from the canvas as one step,
 * and dragged over the picker as one gesture. A color of a palette goes to them in the same way, and they follow it from then on.
 * In a prefab the button at its end lets each copy have its own.
 *
 * @param props - The color property props
 * @returns The rendered field
 */
function ColorProperty(props: IColorPropertyProps): JSX.Element {
  const { textdraws, field, asks } = props;
  const { title, action } = field;

  return (
    <>
      <ColorField
        title={title}
        asks={asks}
        value={getSharedField(textdraws, field)}
        following={toFieldFollowing(textdraws, field)}
        isStep
        toGoal={back => toFieldGoal(field, back)}
        onSet={color => changeField(field, toSetEdit(field, color))}
        onDragStart={() => useDocumentStore.getState().beginGesture(action)}
        onDrag={color => updateFieldGesture(field, toSetEdit(field, color))}
        onDragEnd={keep => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture()}
      />

      <PrefabSettingButton title={title} toPlaces={document => listPlaces(document, listReaders(field, textdraws), field.key)} />
    </>
  );
}

export default ColorProperty;
