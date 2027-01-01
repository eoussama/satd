import type { JSX, KeyboardEvent } from "react";

import type { IPrefabSettingRowProps } from "../../../core/types/props/prefab-setting-row.props.type.ts";

import { t } from "@satd/language";
import { ArrowDown, ArrowUp, Ellipsis, MousePointer2, PencilLine, Trash2 } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { dropSetting, renameSetting, selectTakers, shiftSetting } from "../../../core/prefab/setting.helper.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabSettingField from "../prefab-setting-field/PrefabSettingField.tsx";
import PrefabSettingName from "../prefab-setting-name/PrefabSettingName.tsx";



/**
 * @description
 * A setting of a prefab on its own tab: its name, its value in the field for what it is, and a menu of what else is done with it.
 * A double click on the name types it over, and so does F2 anywhere in the row. The field for that takes the whole row, which has no room for a name beside the value.
 *
 * @param props - The prefab setting row props
 * @returns The rendered row
 */
function PrefabSettingRow(props: IPrefabSettingRowProps): JSX.Element {
  const { target, isFirst, isLast, isRenaming, onRename, onRemove } = props;
  const { setting } = target;
  const { name } = setting;
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isNamedRef = useRef(false);
  const isSelectingRef = useRef(false);
  const more = t("prefabs.prefabSettingRow.moreOfName", { name });

  // The row has the keys again once its name was given, unless its field was left for something else.
  useLayoutEffect(() => {
    if (!isRenaming && isNamedRef.current) {
      isNamedRef.current = false;
      buttonRef.current?.focus();
    }
  }, [isRenaming]);

  /**
   * @description
   * Type the name over with F2
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "F2" && !isRenaming) {
      event.preventDefault();
      event.stopPropagation();
      onRename(true);
    }
  };

  /**
   * @description
   * Tell what has the keys once the menu is closed
   *
   * @returns The canvas once something on it was selected, nothing where something else took them by itself, or the button of the menu
   */
  const findKeys = (): HTMLElement | boolean => {
    const isSelecting = isSelectingRef.current;

    isSelectingRef.current = false;

    return isSelecting ? findCanvas() ?? false : buttonRef.current?.isConnected === true;
  };

  return (
    <div role="group" aria-label={name} data-slot="setting-row" data-setting={setting.id} className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-center gap-x-1.5" onKeyDown={onKeyDown}>
      {isRenaming
        ? (
            <div className="col-span-2 flex">
              <PrefabSettingName
                title={t("prefabs.nameOfTheSetting")}
                name={name}
                isAsked
                onName={(given, isLeft) => {
                  isNamedRef.current = !isLeft;
                  renameSetting(setting, given);
                  onRename(false);
                }}
              />
            </div>
          )
        : (
            <>
              <div className="flex h-6 min-w-0 items-center text-xs text-muted-foreground" onDoubleClick={() => onRename(true)}>
                <span className="truncate select-none" title={name}>{name}</span>
              </div>

              <div className="flex min-h-6 min-w-0 items-center gap-1.5">
                <PrefabSettingField target={target} />

                <DropdownMenu>
                  <Tooltip>
                    <TooltipTrigger render={<DropdownMenuTrigger render={<Button ref={buttonRef} variant="ghost" size="icon-sm" aria-label={more} />} />}>
                      <Ellipsis />
                    </TooltipTrigger>

                    <TooltipContent align="end" className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">{more}</TooltipContent>
                  </Tooltip>

                  <DropdownMenuContent align="end" className="min-w-48" finalFocus={findKeys}>
                    <DropdownMenuItem onClick={() => onRename(true)}>
                      <PencilLine />
                      {t("common.rename")}
                      <DropdownMenuShortcut>F2</DropdownMenuShortcut>
                    </DropdownMenuItem>

                    <DropdownMenuItem disabled={isFirst} onClick={() => shiftSetting(setting, -1)}>
                      <ArrowUp />
                      {t("prefabs.prefabSettingRow.moveUp")}
                    </DropdownMenuItem>

                    <DropdownMenuItem disabled={isLast} onClick={() => shiftSetting(setting, 1)}>
                      <ArrowDown />
                      {t("prefabs.prefabSettingRow.moveDown")}
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        isSelectingRef.current = true;
                        selectTakers(setting);
                      }}
                    >
                      <MousePointer2 />
                      {t("prefabs.selectWhatTakesIt")}
                    </DropdownMenuItem>

                    <DropdownMenuSeparator />

                    <DropdownMenuItem
                      variant="destructive"
                      onClick={() => {
                        onRemove();
                        dropSetting(setting);
                      }}
                    >
                      <Trash2 />
                      {t("prefabs.prefabSettingRow.remove")}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </>
          )}
    </div>
  );
}

export default PrefabSettingRow;
