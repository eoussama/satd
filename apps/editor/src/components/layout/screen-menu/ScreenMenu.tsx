import type { TNullable } from "@eoussama/core";
import type { ISize } from "@satd/viewport";
import type { JSX } from "react";

import { t } from "@satd/language";
import { Check, ChevronDown, Monitor } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { SCREEN_GROUPS } from "../../../core/consts/screen.const.ts";
import { formatScreen, getScreenShape, isSameSize } from "../../../core/view/screen.helper.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { Button } from "../../ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ScreenSize from "../screen-size/ScreenSize.tsx";



/**
 * @description
 * The screens the menu offers, in the order it lists them
 */
const SCREENS: ReadonlyArray<ISize> = SCREEN_GROUPS.flatMap(group => group.screens);

/**
 * @description
 * The target screen in the bar over the stage: the resolution the game's screen is laid out at, whose shape its tooltip says,
 * which opens the menu of the screens to pick from, grouped by shape. Where the bar has little room it is an icon, and its tooltip says the resolution as well.
 * The last item asks for a screen of any size,
 * in two fields that take the place of the button and are as wide as it was, so that nothing beside them moves
 * and a click on what is beside them lands where it was aimed.
 *
 * @returns The rendered button and its menu, or the fields a custom size is typed in
 */
function ScreenMenu(): JSX.Element {
  const screen = useViewStore(state => state.screen);
  const setScreen = useViewStore(state => state.setScreen);
  const [sizing, setSizing] = useState<TNullable<number>>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const refocusRef = useRef(false);
  const sizesRef = useRef(false);
  const offered = SCREENS.some(size => isSameSize(size, screen));

  // The focus goes back to the button once the fields that had it are gone.
  useEffect(() => {
    if (sizing === null && refocusRef.current) {
      refocusRef.current = false;
      triggerRef.current?.focus();
    }
  }, [sizing]);

  /**
   * @description
   * Close the fields a custom size is typed in.
   * Fields closed from the keyboard had the focus, which goes back to the button.
   * Fields that were left have given the focus to what was clicked, and it stays there.
   *
   * @param left - Whether the fields were left for something else
   */
  const onClose = (left: boolean): void => {
    refocusRef.current = !left;
    sizesRef.current = false;
    setSizing(null);
  };

  /**
   * @description
   * Open the fields a custom size is typed in, as wide as the button they take the place of.
   * The menu is told that it closes for them, so that it leaves the focus to the field that takes it:
   * a menu gives the focus back to what had it before, which would close the fields as they open.
   */
  const onSize = (): void => {
    sizesRef.current = true;
    setSizing(triggerRef.current?.getBoundingClientRect().width ?? 0);
  };

  /**
   * @description
   * Take the size that was typed as the target screen, and close the fields
   *
   * @param size - The size as it was typed, in pixels
   * @param left - Whether the fields were left for something else
   */
  const onCommit = (size: ISize, left: boolean): void => {
    setScreen(size);
    onClose(left);
  };

  /**
   * @description
   * Take the screen that was picked in the menu as the target screen
   *
   * @param value - The screen as the menu writes it
   */
  const onPick = (value: string): void => {
    const picked = SCREENS.find(size => formatScreen(size) === value);

    if (picked !== undefined) {
      setScreen(picked);
    }
  };

  if (sizing !== null) {
    return <ScreenSize screen={screen} width={sizing} onCommit={onCommit} onCancel={() => onClose(false)} />;
  }

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger
          render={(
            <DropdownMenuTrigger
              render={<Button ref={triggerRef} variant="ghost" size="sm" className="px-1.5 font-normal text-foreground tabular-nums @max-[26rem]/bar:w-6 @max-[26rem]/bar:px-0" />}
            />
          )}
        >
          <Monitor className="hidden size-3.5 text-muted-foreground @max-[26rem]/bar:block" />
          <span className="sr-only">{t("layout.screenMenu.targetScreen")}</span>
          <span className="@max-[26rem]/bar:sr-only">{formatScreen(screen)}</span>
          <ChevronDown className="size-3.5 text-muted-foreground @max-[36rem]/bar:hidden" />
        </TooltipTrigger>

        <TooltipContent>{t("layout.targetScreenScreenScreenshape", { screen: formatScreen(screen), screenShape: getScreenShape(screen) })}</TooltipContent>
      </Tooltip>

      <DropdownMenuContent align="end" className="min-w-48" finalFocus={() => !sizesRef.current}>
        <DropdownMenuRadioGroup value={formatScreen(screen)} onValueChange={onPick}>
          {SCREEN_GROUPS.map(group => (
            <DropdownMenuGroup key={group.shape}>
              <DropdownMenuLabel>{group.shape}</DropdownMenuLabel>

              {group.screens.map(size => (
                <DropdownMenuRadioItem key={formatScreen(size)} value={formatScreen(size)} closeOnClick>
                  {formatScreen(size)}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuGroup>
          ))}
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <DropdownMenuItem onClick={onSize}>
          <span className="flex size-4 items-center justify-center">
            {!offered && <Check />}
          </span>
          {t("layout.screenMenu.customSize")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default ScreenMenu;
