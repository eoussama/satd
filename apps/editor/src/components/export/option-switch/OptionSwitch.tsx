import type { JSX } from "react";

import type { IOptionSwitchProps } from "../../../core/types/props/option-switch.props.type.ts";

import { useId } from "react";
import { Switch } from "../../ui/switch.tsx";
import OptionRow from "../option-row/OptionRow.tsx";



/**
 * @description
 * An option that is on or off: a switch, and under it what the option does
 *
 * @param props - The option switch props
 * @returns The rendered option
 */
function OptionSwitch(props: IOptionSwitchProps): JSX.Element {
  const { label, hint, checked, onChange } = props;
  const id = useId();

  return (
    <OptionRow label={label} hint={hint} hintId={id}>
      <Switch aria-label={label} aria-describedby={id} checked={checked} onCheckedChange={onChange} />
    </OptionRow>
  );
}

export default OptionSwitch;
