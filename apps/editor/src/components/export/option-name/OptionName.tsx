import type { ChangeEvent, JSX } from "react";

import type { IOptionNameProps } from "../../../core/types/props/option-name.props.type.ts";

import { MAX_NAME_LENGTH } from "@satd/pawn";
import { useId } from "react";
import { Input } from "../../ui/input.tsx";
import OptionRow from "../option-row/OptionRow.tsx";



/**
 * @description
 * An option that is a name in the code: a field it is typed in, and under it what the name is of.
 * What no name can have is typed all the same, and the code shows what is made of it.
 *
 * @param props - The option name props
 * @returns The rendered option
 */
function OptionName(props: IOptionNameProps): JSX.Element {
  const { label, hint, value, onChange } = props;
  const id = useId();

  return (
    <OptionRow label={label} hint={hint} hintId={id}>
      <Input
        aria-label={label}
        aria-describedby={id}
        spellCheck={false}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        maxLength={MAX_NAME_LENGTH}
        value={value}
        className="h-6 w-40 font-mono text-xs"
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
      />
    </OptionRow>
  );
}

export default OptionName;
