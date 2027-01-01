import type { JSX } from "react";

import type { IPrefabSettingFieldProps } from "../../../core/types/props/prefab-setting-field.props.type.ts";

import { t } from "@satd/language";
import { EPieceValue } from "@satd/model";
import { changeTarget, toSettingLabel, toStepped, toTargetFollowing, toTargetGoal, toValue, updateTarget } from "../../../core/prefab/target.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import LineField from "../../generic/line-field/LineField.tsx";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of a setting of a prefab, by what that is: a color, a text or a number. It is the one a color, a text or a number has anywhere else in the properties,
 * and each change of it is a step: what is typed, a drag over the picker, a scrub, a burst of the arrow keys and all that is typed in one stay in a text.
 *
 * @param props - The prefab setting field props
 * @returns The rendered field
 */
function PrefabSettingField(props: IPrefabSettingFieldProps): JSX.Element {
  const { target } = props;
  const { number, setting, value } = target;
  const { kind, name } = setting;
  const onStart = (): void => useDocumentStore.getState().beginGesture(toSettingLabel(setting));
  const onEnd = (keep: boolean): void => keep ? useDocumentStore.getState().commitGesture() : useDocumentStore.getState().cancelGesture();

  switch (kind) {
    case EPieceValue.COLOR:
      return (
        <ColorField
          title={name}
          action={t("prefabs.pickAColorForName", { name })}
          value={isMixed(value) ? value : Number(value)}
          following={toTargetFollowing(target)}
          isStep
          toGoal={back => toTargetGoal(target, back)}
          onSet={color => changeTarget(target, toValue(color))}
          onDragStart={onStart}
          onDrag={color => updateTarget(target, toValue(color))}
          onDragEnd={onEnd}
        />
      );

    case EPieceValue.NUMBER:
      return (
        <NumberField
          {...number}
          title={name}
          value={isMixed(value) ? value : Number(value)}
          onSet={next => changeTarget(target, toValue(next))}
          onStep={(delta, burst) => changeTarget(target, toStepped(number, delta), `setting-${setting.id}:${burst}`)}
          onScrubStart={onStart}
          onScrub={delta => updateTarget(target, toStepped(number, delta))}
          onScrubEnd={onEnd}
        />
      );

    case EPieceValue.TEXT:
      return <LineField title={name} value={isMixed(value) ? value : String(value)} onType={(text, stay) => changeTarget(target, toValue(text), stay)} />;
  }
}

export default PrefabSettingField;
