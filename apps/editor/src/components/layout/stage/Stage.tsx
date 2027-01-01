import type { JSX } from "react";

import { t } from "@satd/language";
import { useId } from "react";
import { TYPING_HELP_ID } from "../../../core/consts/typing.const.ts";
import { RULER_SIZE } from "../../../core/consts/view.const.ts";
import { noteCanvasMenu, openCanvasMenu } from "../../../core/tool/menu.helper.ts";
import { holdMenu } from "../../../core/utils/menu.ts";
import { useCanvas } from "../../../hooks/canvas.hook.ts";
import { useViewStore } from "../../../state/view.state.ts";
import PaletteNotice from "../../palettes/palette-notice/PaletteNotice.tsx";
import PrefabNotice from "../../prefabs/prefab-notice/PrefabNotice.tsx";
import { ContextMenu, ContextMenuTrigger } from "../../ui/context-menu.tsx";
import CanvasWords from "../../words/canvas-words/CanvasWords.tsx";
import CanvasDescription from "../canvas-description/CanvasDescription.tsx";
import CanvasMenu from "../canvas-menu/CanvasMenu.tsx";
import StageNotice from "../stage-notice/StageNotice.tsx";



/**
 * @description
 * The stage: what is left of the window between the toolbox and the panels, and the infinite canvas the game's screen lies on.
 * It is rendered once, as the element the canvases are put in. What it shows is drawn on them straight from the stores,
 * and the wheel, the pointer and the keys move the view without a component rendering.
 * It takes every gesture of a finger for itself, so that none scrolls or zooms the page.
 * The Tab key reaches it, so that the arrow keys move what is selected without a pointer. It is an application to a screen reader,
 * which otherwise keeps those keys to itself, and it is told in words what is on it.
 * The field of a text that is typed right on it is put in it as well, and has the keys then. What a screen reader is told of it stands beside the canvas, hidden.
 * A right click opens its menu, which is about the TextDraw it is on, or about the place where there is none.
 * Beside it, over its top, stands what the stage has to say once: that it shows the document in outline, and why.
 * That is no part of the canvas, so that a click on it is not a click on the canvas. It stands in the middle of what the rulers leave of the stage,
 * which is where the game's screen is, and never over a ruler.
 * In a window so narrow that the panels lie over it, it lies over them once the keyboard goes to it, and not for a click on what shows of it.
 *
 * @returns The rendered stage
 */
function Stage(): JSX.Element {
  const ref = useCanvas<HTMLDivElement>();
  const id = useId();
  const hasRulers = useViewStore(state => state.options.rulers);

  return (
    <main data-area="stage" className="@container relative flex min-w-0 flex-1 max-md:in-data-keyboard:focus-within:z-30">
      <ContextMenu onOpenChange={(isOpen, details) => holdMenu(isOpen, details) && noteCanvasMenu(isOpen)}>
        <ContextMenuTrigger
          render={(
            <div
              ref={ref}
              role="application"
              aria-label={t("layout.stage.canvas")}
              aria-describedby={id}
              data-slot="canvas"
              dir="ltr"
              tabIndex={0}
              onContextMenuCapture={event => openCanvasMenu(event.currentTarget, event.nativeEvent)}
              className="relative min-w-0 flex-1 touch-none overflow-hidden bg-surround outline-none focus-visible:after:pointer-events-none focus-visible:after:absolute focus-visible:after:inset-0 focus-visible:after:border-2 focus-visible:after:border-ring"
            />
          )}
        />

        <CanvasMenu />
      </ContextMenu>

      <CanvasDescription id={id} />
      <p id={TYPING_HELP_ID} hidden>{t("layout.enterForANewLineEscapeWhen")}</p>
      <CanvasWords />

      <div className="pointer-events-none absolute right-0 top-8 z-10 flex flex-col items-center gap-2 px-3 low:px-1" style={{ left: hasRulers ? RULER_SIZE : 0 }}>
        <StageNotice />
        <PrefabNotice />
        <PaletteNotice />
      </div>
    </main>
  );
}

export default Stage;
