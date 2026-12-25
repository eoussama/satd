import type { JSX } from "react";

import type { INumberSettingProps } from "../../../core/types/props/number-setting.props.type.ts";

import { tidy } from "@satd/snap";
import { useRef } from "react";
import NumberField from "../../generic/number-field/NumberField.tsx";



/**
 * @description
 * The field of a setting that is a number, with its unit: the number field of the editor, which is typed in,
 * stepped with the arrow keys and the wheel, and scrubbed by its unit. Every change is told at once,
 * and a scrub that is given up tells the number it began at.
 *
 * @param props - The number setting props
 * @returns The rendered field
 */
function NumberSetting(props: INumberSettingProps): JSX.Element {
  const { unit, title, value, step, min, max, integer, onChange } = props;
  const originRef = useRef(value);

  return (
    <div className="flex w-24">
      <NumberField
        label={unit}
        title={title}
        value={value}
        step={step}
        min={min}
        max={max}
        integer={integer}
        onSet={onChange}
        onStep={delta => onChange(tidy(value + delta, value, delta))}
        onScrubStart={() => {
          originRef.current = value;
        }}
        onScrub={delta => onChange(tidy(originRef.current + delta, originRef.current, delta))}
        onScrubEnd={(keep) => {
          if (!keep) {
            onChange(originRef.current);
          }
        }}
      />
    </div>
  );
}

export default NumberSetting;
