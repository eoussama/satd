import type { JSX } from "react";

import type { THover } from "../../../core/palette/hover.helper.ts";

import { EHudPart } from "@satd/hud";
import { t } from "@satd/language";
import { Play } from "lucide-react";
import { useRef } from "react";
import { isHudShown, showHud, showHudPart } from "../../../core/hud/parts.helper.ts";
import { changeHover, endHover, showHover, toHoverFollowing } from "../../../core/palette/hover.helper.ts";
import { formatScreen } from "../../../core/view/screen.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import PlaySwitch from "../play-switch/PlaySwitch.tsx";



/**
 * @description
 * The bar over the preview. At its start is what it is, with the target screen. In its middle stands what is switched in it,
 * one after the other: the HUD and the chat, which show as they do over the canvas, whether the player selects,
 * whether the rectangles that react show, and the color what is pointed at takes, which is the project's and can follow one of a palette. At its end is the way back.
 * In a window too narrow for the three beside one another, what is switched goes under the others.
 *
 * @returns The rendered bar
 */
function PlayBar(): JSX.Element {
  const screen = useViewStore(state => state.screen);
  const hoverColor = useViewStore(state => state.hoverColor);
  const hoverNamed = useViewStore(state => state.hoverNamed);
  const showsHud = useSettingsStore(state => isHudShown(state.settings.hud));
  const showsChat = useSettingsStore(state => state.settings.hud.parts.chat);
  const isSelecting = usePlayStore(state => state.isSelecting);
  const showsAreas = usePlayStore(state => state.showsAreas);
  const originRef = useRef<THover>({ hoverColor, hoverNamed });

  return (
    <div data-slot="play-bar" className="grid min-h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-x-5 gap-y-2 px-4 max-[64rem]:flex max-[64rem]:flex-wrap max-[64rem]:justify-between max-[64rem]:py-2">
      <div className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
        <Play aria-hidden="true" className="size-4 shrink-0" />
        <span className="font-semibold">{t("play.playBar.preview")}</span>
        <span className="text-muted-foreground tabular-nums">{formatScreen(screen)}</span>
      </div>

      <div data-slot="play-switches" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground max-[64rem]:order-last max-[64rem]:w-full">
        <PlaySwitch label="HUD" hint={t("play.whatTheGameShowsAsOverThe")} checked={showsHud} onChange={showHud} />
        <PlaySwitch label={t("play.playBar.chat")} hint={t("play.theChatOfSaMpAsOver")} checked={showsChat} onChange={isShown => showHudPart(EHudPart.CHAT, isShown)} />
        <PlaySwitch label={t("play.playBar.selecting")} hint={t("play.whatAPlayerSeesOnceAScript")} checked={isSelecting} onChange={usePlayStore.getState().setSelecting} />
        <PlaySwitch label={t("play.playBar.clickAreas")} hint={t("play.whereEachReactsADashedOneNever")} checked={showsAreas} onChange={usePlayStore.getState().setAreas} />

        <div className="flex items-center gap-2 whitespace-nowrap">
          {t("play.playBar.hoverColor")}

          <div className="flex w-32 text-foreground">
            <ColorField
              title={t("play.playBar.hoverColor")}
              side="bottom"
              value={hoverColor}
              following={toHoverFollowing(hoverNamed)}
              onSet={changeHover}
              onDragStart={() => {
                originRef.current = { hoverColor, hoverNamed };
              }}
              onDrag={color => showHover(color, originRef.current)}
              onDragEnd={keep => endHover(originRef.current, keep)}
            />
          </div>
        </div>
      </div>

      <Button variant="outline" className="gap-2 justify-self-end text-xs" onClick={() => useDialogStore.getState().closePreview()}>
        {t("play.backToEditing")}
        <Kbd aria-hidden="true">Esc</Kbd>
      </Button>
    </div>
  );
}

export default PlayBar;
