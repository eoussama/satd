import { useViewStore } from "../../state/view.state.ts";
import { fitView, isSameCamera } from "./camera.helper.ts";
import { getScreenRect } from "./units.helper.ts";



/**
 * @description
 * Keep the game's screen whole in view as something of the editor takes room from the stage or gives it back, when all of it was in view.
 * It is called right before, or right after, what does so is changed. A view the user moved stays where it is.
 * The stage is as large as it was where one panel takes the place of another, and what makes it change later is none of what was changed here.
 */
export function keepFitted(): void {
  const { camera, options, screen, stage } = useViewStore.getState();

  if (stage.width > 0 && stage.height > 0 && isSameCamera(camera, fitView(getScreenRect(screen), stage, options))) {
    const stop = useViewStore.subscribe((state, before) => {
      if (state.stage === stage) {
        return;
      }

      stop();

      if (before.camera === camera) {
        state.fitScreen();
      }
    });

    // The stage is told its size in the frame what was changed shows in.
    requestAnimationFrame(() => requestAnimationFrame(stop));
  }
}
