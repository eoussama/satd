import type { JSX } from "react";

import type { ISettingGroupProps } from "../../../core/types/props/setting-group.props.type.ts";

import { useId } from "react";



/**
 * @description
 * A group of the settings: settings that belong together, under a heading that names them
 *
 * @param props - The setting group props
 * @returns The rendered group
 */
function SettingGroup(props: ISettingGroupProps): JSX.Element {
  const { title, children } = props;
  const id = useId();

  return (
    <section aria-labelledby={id} className="flex flex-col border-b px-4 py-3 last:border-b-0">
      <h3 id={id} className="flex h-6 items-center text-xs font-semibold text-muted-foreground">{title}</h3>

      {children}
    </section>
  );
}

export default SettingGroup;
