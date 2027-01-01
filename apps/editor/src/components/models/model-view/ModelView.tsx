import type { TNullable } from "@eoussama/core";
import type { JSX, KeyboardEvent, PointerEvent } from "react";

import type { ITurn } from "../../../core/model/turn.helper.ts";
import type { IModelViewProps } from "../../../core/types/props/model-view.props.type.ts";

import { getLanguage, joinParts, t } from "@satd/language";
import { useEffect, useRef, useState } from "react";
import { DEGREES_PER_PIXEL, SCROLL_REST, TURN_STEPS, VIEW_OPTIONS } from "../../../core/consts/model-view.const.ts";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { formatModel } from "../../../core/model/number.helper.ts";
import { countZoomSteps, isView, toTurnEdit, toViewEdit, toZoomEdit } from "../../../core/model/turn.helper.ts";
import { formatNumber } from "../../../core/properties/number.helper.ts";
import { changeField, updateFieldGesture } from "../../../core/properties/readers.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { isMainPress } from "../../../core/utils/press.ts";
import { useModelName } from "../../../hooks/model-name.hook.ts";
import { usePreviewPicture } from "../../../hooks/preview-picture.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { useDocumentStore } from "../../../state/document.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { usePreviewStore } from "../../../state/preview.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A press on the view that may become a drag, or is one
 */
interface IDrag {

  /**
   * @description
   * The pointer that pressed
   */
  readonly pointer: number;

  /**
   * @description
   * Where it pressed, in CSS pixels of the window
   */
  readonly x: number;

  /**
   * @description
   * Where it pressed, in CSS pixels of the window
   */
  readonly y: number;

  /**
   * @description
   * Whether the pointer moved since, which is when the drag began
   */
  started: boolean;
}

/**
 * @description
 * How far each arrow key turns the model: to the side its front goes, or up or down
 */
const ARROWS: Readonly<Record<string, readonly [across: number, down: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

/**
 * @description
 * How many steps away from the model each key puts the camera
 */
const ZOOM_KEYS: Readonly<Record<string, number>> = { "+": -1, "=": -1, "-": 1 };

/**
 * @description
 * How long the wheel and the keys have to rest before the next step is another step of the history, in milliseconds
 */
const STEP_REST = 500;

/**
 * @description
 * How many runs of steps the views have told of so far, so that no two are ever called the same
 */
let runs = 0;

/**
 * @description
 * A small view of the model of a preview, to turn it by hand: a rotation is three numbers nobody can guess.
 *
 * - Dragging it turns the model as if it were held by its front: sideways about its upright axis, and up and down toward the viewer.
 *   With Shift held it rolls. A drag is one step of the history, and Escape gives it up.
 * - The wheel moves the camera closer and further away, unless it is scrolling the panel the view is in: a scroll that brings
 *   the view under the pointer goes on.
 * - With the focus on it, the arrow keys turn the model, by more with Shift, and plus and minus move the camera.
 * - Beside it are the ready views.
 *
 * It shows the very picture the game view does, which the canvas is painted with, and turns every preview that is selected.
 * Without a picture there is nothing to hold on to: it says why there is none where the reason is that nothing is known of the game,
 * and the ready views still work.
 *
 * @param props - The model view props
 * @returns The rendered view
 */
function ModelView(props: IModelViewProps): JSX.Element {
  const { textdraw } = props;
  const { model, rotation, zoom } = textdraw.preview;
  const known = useModelName(model);
  const { action } = NUMBER_FIELDS.rotationX;
  const [canvasRef, shown] = usePreviewPicture(textdraw.id);
  const [dragging, setDragging] = useState(false);
  const isKnown = useGameStore(state => state.game !== null);
  const isLacking = usePreviewStore(state => (state.notes.get(textdraw.id)?.lack ?? null) !== null);
  const viewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<TNullable<IDrag>>(null);
  const runRef = useRef({ time: -Infinity, name: "" });

  /**
   * @description
   * Tell which run of steps a step belongs to: the one before it when that was a moment ago, and a new one otherwise
   *
   * @param kind - What the step does
   * @param time - When it was asked for, in milliseconds
   * @returns What the run is called
   */
  const toRun = (kind: string, time: number): string => {
    const run = runRef.current;

    if (time - run.time > STEP_REST) {
      run.name = `view-${++runs}`;
    }

    run.time = time;

    return `${kind}:${run.name}`;
  };

  /**
   * @description
   * End the press, and the drag it became
   *
   * @param keep - Whether what the drag turned is kept
   */
  const end = (keep: boolean): void => {
    const drag = dragRef.current;

    dragRef.current = null;
    setDragging(false);

    if (drag?.started === true) {
      const { commitGesture, cancelGesture } = useDocumentStore.getState();

      (keep ? commitGesture : cancelGesture)();
    }
  };

  // Escape gives a drag up. It is heard before anything else hears it, and kept from the shortcuts.
  useEffect(() => {
    if (!dragging) {
      return;
    }

    /**
     * @description
     * Give the drag up on Escape
     *
     * @param event - The key press, anywhere in the window
     */
    const onEscape = (event: globalThis.KeyboardEvent): void => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        end(false);
      }
    };

    window.addEventListener("keydown", onEscape, true);

    return () => window.removeEventListener("keydown", onEscape, true);
  });

  // The wheel has to be listened to actively: a passive listener cannot keep the panel from scrolling under the view.
  useEffect(() => {
    const view = viewRef.current;
    let scrolled = -Infinity;
    let turned = -Infinity;
    let rest = 0;

    /**
     * @description
     * Take note that something around the view was scrolled
     *
     * @param event - The scroll
     */
    const onScroll = (event: Event): void => {
      if (event.target instanceof Node && event.target.contains(view)) {
        scrolled = event.timeStamp;
      }
    };

    /**
     * @description
     * Move the camera with the wheel, unless the wheel is in the middle of scrolling the panel
     *
     * @param event - The turn of the wheel
     */
    const onWheel = (event: WheelEvent): void => {
      // What was left of a turn a while ago is no part of this one. Counted before anything else asks the turn how far it goes,
      // which would have Firefox tell of it in pixels from then on, and not in the lines that are counted.
      const [steps, left] = countZoomSteps(event.timeStamp - turned > STEP_REST ? 0 : rest, event);

      if (event.deltaY === 0 || event.timeStamp - scrolled < SCROLL_REST) {
        return;
      }

      event.preventDefault();

      turned = event.timeStamp;
      rest = left;

      if (steps !== 0) {
        changeField(NUMBER_FIELDS.zoom, toZoomEdit(steps), toRun("zoom", event.timeStamp));
      }
    };

    if (!shown) {
      return;
    }

    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    view?.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      view?.removeEventListener("wheel", onWheel);
    };
  }, [shown]);

  /**
   * @description
   * Take note of a press of the main button on the picture
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (shown && isMainPress(event) && dragRef.current === null) {
      dragRef.current = { pointer: event.pointerId, x: event.clientX, y: event.clientY, started: false };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    }
  };

  /**
   * @description
   * Turn the model as the pointer moves with the button down, counted from how it was turned when it was pressed
   *
   * @param event - The pointer moving
   */
  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const drag = dragRef.current;

    if (drag === null || drag.pointer !== event.pointerId) {
      return;
    }

    const across = Math.round((event.clientX - drag.x) * DEGREES_PER_PIXEL);
    const down = Math.round((event.clientY - drag.y) * DEGREES_PER_PIXEL);

    if (!drag.started) {
      if (across === 0 && down === 0) {
        return;
      }

      drag.started = true;
      setDragging(true);
      useDocumentStore.getState().beginGesture(action);
    }

    const turn: ITurn = event.shiftKey ? { across: 0, down: 0, roll: across } : { across, down, roll: 0 };

    updateFieldGesture(NUMBER_FIELDS.rotationX, toTurnEdit(turn));
  };

  /**
   * @description
   * End the press of the pointer that made it
   *
   * @param event - The pointer going up or being taken away
   * @param keep - Whether what was turned is kept
   */
  const onRelease = (event: PointerEvent<HTMLDivElement>, keep: boolean): void => {
    if (dragRef.current?.pointer === event.pointerId) {
      end(keep);
    }
  };

  /**
   * @description
   * Turn the model with the arrow keys, and move the camera with plus and minus
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const arrow = ARROWS[event.key];
    const steps = ZOOM_KEYS[event.key];

    // With Ctrl, Alt or the command key the press is a shortcut's.
    if (event.ctrlKey || event.metaKey || event.altKey || (arrow === undefined && steps === undefined)) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (arrow !== undefined) {
      const size = TURN_STEPS[event.shiftKey ? 1 : 0];

      changeField(NUMBER_FIELDS.rotationX, toTurnEdit({ across: arrow[0] * size, down: arrow[1] * size, roll: 0 }), toRun("turn", event.timeStamp));
    }
    else if (steps !== undefined) {
      changeField(NUMBER_FIELDS.zoom, toZoomEdit(steps), toRun("zoom", event.timeStamp));
    }
  };

  const name = formatModel(model, known);

  return (
    <div data-slot="model-view" className="grid grid-cols-[minmax(0,1fr)_3.25rem] gap-1.5">
      <Tooltip>
        <TooltipTrigger
          render={(
            <div
              ref={viewRef}
              role={shown ? "application" : "group"}
              tabIndex={shown ? 0 : -1}
              aria-roledescription={t("models.modelView.modelView")}
              aria-label={t("models.nameTurnedXYZAtA", { name, x: formatNumber(rotation.x), y: formatNumber(rotation.y), z: formatNumber(rotation.z), zoom: formatNumber(zoom) })}
              data-dragging={dragging ? "" : undefined}
              className={cn(
                "relative aspect-square max-h-56 w-full touch-none overflow-hidden rounded-md border border-input bg-checker transition-colors focus-frame data-dragging:border-ring",
                shown && "cursor-grab hover:border-muted-foreground data-dragging:cursor-grabbing",
              )}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={event => onRelease(event, true)}
              onPointerCancel={event => onRelease(event, false)}
              onKeyDown={onKeyDown}
            />
          )}
        >
          <canvas ref={canvasRef} aria-hidden width={1} height={1} className={cn("mx-auto h-full object-contain", !shown && "invisible")} />

          {!shown && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-stage p-3 text-center text-[0.6875rem] leading-4 text-pretty text-muted-foreground">
              <span className="line-clamp-2 text-xs text-foreground">{name}</span>

              {!isKnown && (
                <>
                  <span>{t("models.itShowsOnceTheEditorHasYour")}</span>
                  <Button size="sm" variant="outline" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>{t("models.modelView.gameFiles")}</Button>
                </>
              )}

              {isLacking && <span>{t("models.modelView.noPicture")}</span>}
            </div>
          )}
        </TooltipTrigger>

        {shown && (
          <TooltipContent side="inline-start" className="h-auto max-w-56 flex-col items-start gap-0.5 py-1 whitespace-normal">
            <span>{t("models.dragToTurnTheModel")}</span>
            <span className="text-muted-foreground">{t("models.withShiftItRollsTheWheelMoves")}</span>
          </TooltipContent>
        )}
      </Tooltip>

      <div role="group" aria-label={t("models.modelView.readyViews")} className="flex flex-col gap-1">
        {VIEW_OPTIONS.map(([view, label, title]) => (
          <Tooltip key={view}>
            <TooltipTrigger
              render={(
                <Button
                  variant="outline"
                  size="sm"
                  aria-label={joinParts([label, title.toLocaleLowerCase(getLanguage())])}
                  aria-pressed={isView(rotation, view)}
                  className="w-full px-1 aria-pressed:border-muted-foreground aria-pressed:bg-accent"
                  onClick={() => changeField(NUMBER_FIELDS.rotationX, toViewEdit(view))}
                />
              )}
            >
              {label}
            </TooltipTrigger>

            <TooltipContent side="inline-start">{title}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </div>
  );
}

export default ModelView;
