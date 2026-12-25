import type { JSX } from "react";

import type { ISettingRowProps } from "../../../core/types/props/setting-row.props.type.ts";



/**
 * @description
 * A row of the settings: the name of a setting, what it does under the name when that needs saying,
 * and its control at the end of the row.
 *
 * @param props - The setting row props
 * @returns The rendered row
 */
function SettingRow(props: ISettingRowProps): JSX.Element {
  const { label, hint, children } = props;

  return (
    <div data-slot="setting-row" className="grid min-h-8 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-1.5">
      <div className="flex min-w-0 flex-col">
        <span>{label}</span>
        {hint !== undefined && <span className="text-xs text-pretty text-muted-foreground">{hint}</span>}
      </div>

      <div className="flex items-center justify-end gap-1.5">{children}</div>
    </div>
  );
}

export default SettingRow;
