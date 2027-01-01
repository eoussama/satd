import type { JSX } from "react";

import type { ISelectOption, ISelectPropertyProps } from "../../../core/types/props/select-property.props.type.ts";

import { t } from "@satd/language";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../../ui/select.tsx";



/**
 * @description
 * A select for one of a few values, such as a scope or a font. It shows what the value it is given is called,
 * or Mixed for values that differ, and lists its values under the names of their groups when they have any.
 * Picking the value it already shows tells nothing.
 *
 * @param props - The select property props
 * @returns The rendered select
 */
function SelectProperty<T extends number | string>(props: ISelectPropertyProps<T>): JSX.Element {
  const { title, value, options, onChange } = props;
  const groups = options.reduce<Array<{ name: string | undefined; options: Array<ISelectOption<T>> }>>((list, option) => {
    const last = list.at(-1);

    if (last !== undefined && last.name === option.group) {
      last.options.push(option);
    }
    else {
      list.push({ name: option.group, options: [option] });
    }

    return list;
  }, []);

  return (
    <Select
      items={options.map(option => ({ value: option.value, label: option.label }))}
      value={isMixed(value) ? null : value}
      onValueChange={(picked: T | null) => {
        if (picked !== null && picked !== value) {
          onChange(picked);
        }
      }}
    >
      <SelectTrigger aria-label={title}>
        <SelectValue placeholder={t("properties.selectProperty.mixed")} />
      </SelectTrigger>

      <SelectContent>
        {groups.map(group => (
          <SelectGroup key={group.name ?? ""}>
            {group.name !== undefined && <SelectLabel>{group.name}</SelectLabel>}

            {group.options.map(option => (
              <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
            ))}
          </SelectGroup>
        ))}
      </SelectContent>
    </Select>
  );
}

export default SelectProperty;
