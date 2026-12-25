import type { JSX } from "react";

import type { IOptionChoiceProps } from "../../../core/types/props/option-choice.props.type.ts";

import { useId } from "react";
import { ToggleGroup, ToggleGroupItem } from "../../ui/toggle-group.tsx";
import OptionRow from "../option-row/OptionRow.tsx";



/**
 * @description
 * An option that has one of a few values: a button for each, of which the one of the value it has is pressed,
 * and under them what that value does. A click on the one that is pressed changes nothing.
 * A value none of the buttons has, which a project file can hold, presses none and says nothing.
 *
 * @param props - The option choice props
 * @returns The rendered option
 */
function OptionChoice<T extends string>(props: IOptionChoiceProps<T>): JSX.Element {
  const { label, value, choices, onChange } = props;
  const id = useId();
  const chosen = choices.find(choice => choice.value === value);

  return (
    <OptionRow label={label} hint={chosen?.hint ?? ""} hintId={id}>
      <ToggleGroup
        aria-label={label}
        aria-describedby={id}
        value={[value]}
        onValueChange={(pressed: Array<string>) => {
          const picked = choices.find(choice => choice.value === pressed[0]);

          if (picked !== undefined) {
            onChange(picked.value);
          }
        }}
      >
        {choices.map(choice => <ToggleGroupItem key={choice.value} value={choice.value} className="flex-none px-2">{choice.label}</ToggleGroupItem>)}
      </ToggleGroup>
    </OptionRow>
  );
}

export default OptionChoice;
