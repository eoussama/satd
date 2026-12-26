import type { JSX } from "react";

import { Play } from "lucide-react";
import { useRef } from "react";
import { formatScreen } from "../../../core/view/screen.helper.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import ColorField from "../../generic/color-field/ColorField.tsx";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import PlaySwitch from "../play-switch/PlaySwitch.tsx";



/**
 * @description
 * The bar over the preview. At its start is what it is, with the target screen. In its middle stands what is switched in it,
 * one after the other: whether the player selects, whether the rectangles that react show, and the color what is pointed at takes,
 * which is the project's. At its end is the way back. In a window too narrow for the three beside one another, what is switched goes under the others.
 *
 * @returns The rendered bar
 */
function PlayBar(): JSX.Element {
  const screen = useViewStore(state => state.screen);
  const hoverColor = useViewStore(state => state.hoverColor);
  const isSelecting = usePlayStore(state => state.isSelecting);
  const showsAreas = usePlayStore(state => state.showsAreas);
  const { setHoverColor } = useViewStore.getState();
  const originRef = useRef(hoverColor);

  return (
    <div data-slot="play-bar" className="grid min-h-13 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-x-5 gap-y-2 px-4 max-[56rem]:flex max-[56rem]:flex-wrap max-[56rem]:justify-between max-[56rem]:py-2">
      <div className="flex min-w-0 items-center gap-2.5 whitespace-nowrap">
        <Play aria-hidden="true" className="size-4 shrink-0" />
        <span className="font-semibold">Preview</span>
        <span className="text-muted-foreground tabular-nums">{formatScreen(screen)}</span>
      </div>

      <div data-slot="play-switches" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground max-[56rem]:order-last max-[56rem]:w-full">
        <PlaySwitch label="Selecting" hint="What a player sees once a script calls SelectTextDraw" checked={isSelecting} onChange={usePlayStore.getState().setSelecting} />
        <PlaySwitch label="Click areas" hint="Where each reacts. A dashed one never does." checked={showsAreas} onChange={usePlayStore.getState().setAreas} />

        <div className="flex items-center gap-2 whitespace-nowrap">
          Hover color

          <div className="flex w-32 text-foreground">
            <ColorField
              title="Hover color"
              side="bottom"
              value={hoverColor}
              onSet={setHoverColor}
              onDragStart={() => {
                originRef.current = hoverColor;
              }}
              onDrag={setHoverColor}
              onDragEnd={keep => !keep && setHoverColor(originRef.current)}
            />
          </div>
        </div>
      </div>

      <Button variant="outline" className="gap-2 justify-self-end text-xs" onClick={() => useDialogStore.getState().closePreview()}>
        Back to editing
        <Kbd aria-hidden="true">Esc</Kbd>
      </Button>
    </div>
  );
}

export default PlayBar;
