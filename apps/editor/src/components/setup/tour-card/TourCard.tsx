import type { TNullable } from "@eoussama/core";
import type { FocusEvent, JSX } from "react";

import { t } from "@satd/language";
import { Coffee } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { TOUR_KEYS, TOUR_STEPS } from "../../../core/consts/tour.const.ts";
import { isCovered } from "../../../core/dialog/dialog.helper.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { isReachable, listStops } from "../../../core/focus/stops.helper.ts";
import { endTour } from "../../../core/setup/end.helper.ts";
import { clickOnce, pressOnce } from "../../../core/setup/press.helper.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { useTourPlace } from "../../../hooks/tour-place.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import TipLink from "../../generic/tip-link/TipLink.tsx";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Popover, PopoverContent } from "../../ui/popover.tsx";



/**
 * @description
 * Go on at the top of the page as the Tab key leaves the card at its end. What a popover has there hands the focus to what comes after its button,
 * and this one has none: it is the last thing on the page, and the focus would stay on something nobody sees.
 *
 * @param event - The focus going to something in the card or to one of its ends
 */
function goOn(event: FocusEvent): void {
  if (event.target === document.activeElement && event.target.matches("[data-base-ui-focus-guard]")) {
    listStops(document.body).find(isReachable)?.focus();
  }
}

/**
 * @description
 * A step of the tour: a frame around a part of the editor, and beside it a card that says what that is for, with the ways on, back and out.
 * It only points. Nothing is dimmed and nothing is kept from being used: whoever wants to try at once what a card says does so, and the card stays.
 *
 * - What goes on has the focus as the tour begins and keeps it, so Enter goes through all of it. A screen reader is told each title and text.
 * - Escape ends the tour while the focus is in the card. On the canvas it does what it always does there. The Tab key goes from the card to the top of the page.
 * - While something lies over the editor, as the preview does, the card is gone. It is there again after that, and has the focus only where it had it before.
 * - A step whose part of the editor is not in view points at what brings it, and says so.
 * - The last one has a link to leave a tip over its buttons. It has the focus only for whoever goes to it, and the card stays as it is followed.
 *
 * @returns The rendered step, or nothing while something lies over the editor
 */
function TourCard(): TNullable<JSX.Element> {
  const index = useDialogStore(state => state.tour ?? 0);
  const isHidden = useDialogStore(isCovered);
  const { goTour } = useDialogStore.getState();
  const { shortcut } = useCommand(ECommand.COMMAND_MENU);
  const step = TOUR_STEPS[index] ?? TOUR_STEPS[0];
  const place = useTourPlace(step, !isHidden);
  const id = useId();
  const nextRef = useRef<HTMLButtonElement>(null);
  // It begins with the focus.
  const isFocusedRef = useRef(true);
  const isLast = index === TOUR_STEPS.length - 1;
  const [beforeKeys = "", afterKeys = ""] = step.keys?.split(TOUR_KEYS) ?? [];

  /**
   * @description
   * Check if the focus is in the card, by the button that is in every step
   *
   * @returns True if something in the card has it, false otherwise
   */
  const hasFocus = (): boolean => nextRef.current?.closest("[data-area=tour]")?.contains(document.activeElement) === true;

  // The store tells that something comes over the editor while the card is still there, with what has the focus in it.
  // Where one thing makes room for the next, as the command menu does for what is run from it, the card did not come back in between.
  useEffect(() => useDialogStore.subscribe((state, last) => {
    if (state.tour === null) {
      // It was started over.
      isFocusedRef.current = true;
    }
    else if (isCovered(state) && !isCovered(last) && nextRef.current !== null) {
      isFocusedRef.current = hasFocus();
    }
  }), []);

  // The button that was pressed is not in every step.
  useLayoutEffect(() => {
    if (document.activeElement === document.body && nextRef.current !== null) {
      nextRef.current.focus({ preventScroll: true });
    }
  }, [index]);

  if (isHidden || place === null) {
    return null;
  }

  const { frame: { x, y, width, height }, pointer } = place;

  return (
    <div className="contents" onFocus={goOn}>
      <div aria-hidden="true" data-slot="tour-frame" className="pointer-events-none fixed z-50 rounded-lg border-2 border-primary forced-color-adjust-none forced-colors:border-ring" style={{ left: x, top: y, width, height }} />

      <Popover
        open
        onOpenChange={(_, details) => {
          if (details.reason === "escape-key" && hasFocus()) {
            endTour();
          }
          else {
            // What is pressed and typed beside the card is for what it lands on.
            details.cancel();
            details.allowPropagation();
          }
        }}
      >
        <PopoverContent
          data-area="tour"
          aria-labelledby={`${id}-title`}
          aria-describedby={`${id}-text`}
          anchor={{ getBoundingClientRect: () => new DOMRect(x, y, width, height) }}
          side={step.side}
          sideOffset={8}
          initialFocus={() => isFocusedRef.current ? nextRef.current : false}
          finalFocus={false}
          className="w-76 gap-3 px-4 py-3.5"
          onKeyDownCapture={pressOnce}
          onClickCapture={clickOnce}
        >
          <div aria-live="polite" aria-atomic="true" className="flex flex-col gap-1">
            <h2 id={`${id}-title`} className="font-semibold">{step.title}</h2>

            <p id={`${id}-text`} className="text-pretty text-muted-foreground">
              {pointer.text}
              {step.keys !== undefined && shortcut !== null && (
                <>
                  {` ${beforeKeys}`}
                  <Kbd>{shortcut}</Kbd>
                  {afterKeys}
                </>
              )}
            </p>
          </div>

          {isLast && (
            <div className="flex flex-wrap items-center justify-between gap-x-2 border-t pt-2 text-xs">
              <p className="text-muted-foreground">{t("setup.satdIsFreeAndOpenSource")}</p>

              <TipLink className="-mx-1.5 inline-flex h-6 items-center gap-1 rounded-md px-1.5 font-medium whitespace-nowrap transition-colors hover:bg-muted active:bg-accent focus-frame">
                <Coffee className="size-3.5 shrink-0" />
                {t("setup.leaveATip")}
              </TipLink>
            </div>
          )}

          <div className="flex items-center gap-1">
            <span className="flex-1 text-xs text-muted-foreground tabular-nums">{t("common.countOfAll", { count: index + 1, all: TOUR_STEPS.length })}</span>
            {!isLast && <Button variant="ghost" size="sm" onClick={endTour}>{t("setup.tourCard.skip")}</Button>}
            {index > 0 && <Button variant="ghost" size="sm" onClick={() => goTour(index - 1)}>{t("setup.tourCard.back")}</Button>}
            <span key="next" data-area-start className="contents">
              <Button ref={nextRef} size="sm" onClick={() => isLast ? endTour() : goTour(index + 1)}>{isLast ? t("setup.tourCard.done") : t("setup.tourCard.next")}</Button>
            </span>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default TourCard;
