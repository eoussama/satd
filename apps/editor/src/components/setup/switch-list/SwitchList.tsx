import type { JSX } from "react";

import type { ISwitchListProps } from "../../../core/types/props/switch-list.props.type.ts";

import { useId } from "react";
import { Switch } from "../../ui/switch.tsx";



/**
 * @description
 * A few things that are on or off each by itself, in one line: a switch for each, with what it is called before it, which can be clicked as well
 *
 * @param props - The switch list props
 * @returns The rendered switches
 */
function SwitchList(props: ISwitchListProps): JSX.Element {
  const { items } = props;
  const id = useId();

  return (
    <div className="flex min-h-6 flex-wrap items-center gap-x-5 gap-y-1">
      {items.map(({ isOn, label, set }) => (
        <div key={label} className="flex h-6 items-center whitespace-nowrap">
          <label htmlFor={`${id}-${label}`} className="cursor-pointer pe-2">{label}</label>
          <Switch id={`${id}-${label}`} aria-label={label} checked={isOn} onCheckedChange={set} />
        </div>
      ))}
    </div>
  );
}

export default SwitchList;
