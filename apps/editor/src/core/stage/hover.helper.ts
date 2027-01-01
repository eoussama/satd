import { EMemberKind } from "@satd/model";
import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { GUIDE_REACH } from "../consts/guide.const.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { HOVER_SLACK } from "../consts/stage.const.ts";
import { readReach } from "../group/reach.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findGuideAt } from "../tool/guide-pick.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { findTextDrawAt } from "./hit.helper.ts";



/**
 * @description
 * Keep the hover store told of what the pointer is over on the canvas, with no component in between: the TextDraw there, or the group around it
 * that a click takes as one, by what is selected and whether Control or Command is held.
 * It is found from the layout of the document, by what the game paints where the pointer is.
 * It is found again whenever the pointer moves, and whenever what is under a pointer that has not moved may have changed:
 * the camera, the target screen, the rulers, the document, what is hidden or locked, the widths text is laid out with.
 * A hidden TextDraw is not found, since it is not there to point at, and neither is a locked one, which the pointer leaves alone.
 * Nothing is found while a drag goes on, while the pointer is over a handle, while a tool is taken up, which takes nothing of what is there,
 * or over a text that is typed on the canvas, which has the press whatever lies over it.
 * Where a press would take a guide it is the guide that is found, which the store of the guides is told, and not the TextDraw under it.
 * The hand takes neither, and leaves the guides out.
 * While the pointer is off the stage the store is left to whoever else tells it, the list of layers:
 * it is only told that the pointer is over nothing once, when the pointer leaves.
 *
 * @returns Stops the listening
 */
export function trackHover(): () => void {
  let over = false;

  /**
   * @description
   * Find the TextDraw under the pointer and tell the hover store
   */
  const update = onceChanged((): void => {
    const { position } = useCursorStore.getState();
    const { drag, handle, tool } = useToolStore.getState();

    // A drag has its own say of what is under the pointer, and a press on a handle takes the handle and not what is under it.
    if (position !== null && (drag !== null || handle !== null || tool !== null || TYPING_PART.get()?.isOverText(position) === true)) {
      over = true;
      useHoverStore.getState().hover(null);
      useGuideStore.getState().hover(null);

      return;
    }

    if (position === null) {
      if (over) {
        over = false;
        useHoverStore.getState().hover(null);
        useGuideStore.getState().hover(null);
      }

      return;
    }

    const { camera, hand, options } = useViewStore.getState();
    const guide = hand ? null : findGuideAt(position, GUIDE_REACH);

    over = true;
    useGuideStore.getState().hover(guide?.id ?? null);

    if (guide !== null) {
      useHoverStore.getState().hover(null);

      return;
    }

    const { history, hidden, locked } = useDocumentStore.getState();
    const found = isUnderRuler(position, options)
      ? null
      : findTextDrawAt(readScreenLayout(), history.present.state.textdraws, screenToWorld(camera, position), HOVER_SLACK / camera.zoom, id => hidden.has(id) || locked.has(id));

    const thing = found === null ? null : readReach(useToolStore.getState().isDeep)(found);

    useHoverStore.getState().hover(thing?.kind === EMemberKind.TEXTDRAW ? thing.id : null, thing?.kind === EMemberKind.GROUP ? thing.id : null);
  });

  const unsubscribes = [
    useCursorStore.subscribe(update),
    useViewStore.subscribe(update),
    useDocumentStore.subscribe(update),
    useGameStore.subscribe(update),
    useToolStore.subscribe(update),
    useTypingStore.subscribe(({ typed }, before) => (typed === null) !== (before.typed === null) && update()),
  ];

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
