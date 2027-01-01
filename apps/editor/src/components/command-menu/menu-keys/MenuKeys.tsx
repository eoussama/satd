import type { JSX } from "react";

import type { IMenuKeysProps } from "../../../core/types/props/menu-keys.props.type.ts";

import { t } from "@satd/language";
import { Kbd } from "../../ui/kbd.tsx";



/**
 * @description
 * The line under the command menu that says what the keys do: the arrows, where there are rows to go to, Enter, with what it does
 * to the row that is on, and Escape, which goes back or closes.
 *
 * @param props - The menu keys props
 * @returns The rendered line
 */
function MenuKeys(props: IMenuKeysProps): JSX.Element {
  const { count, enter, isNested } = props;
  const keys: ReadonlyArray<readonly [key: string, meaning: string]> = [
    ...count > 1 ? [["↑↓", t("commandMenu.menuKeys.move")] as const] : [],
    ...enter === null ? [] : [["Enter", enter] as const],
    ["Esc", isNested ? t("commandMenu.menuKeys.back") : t("commandMenu.menuKeys.close")],
  ];

  return (
    <div aria-hidden="true" className="flex h-8 shrink-0 items-center gap-4 border-t px-3 text-xs text-muted-foreground">
      {keys.map(([key, meaning]) => (
        <span key={key} className="flex items-center gap-1.5">
          <Kbd>{key}</Kbd>
          {meaning}
        </span>
      ))}
    </div>
  );
}

export default MenuKeys;
