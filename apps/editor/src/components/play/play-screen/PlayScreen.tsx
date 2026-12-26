import type { JSX } from "react";

import { useId } from "react";
import { usePlay } from "../../../hooks/play.hook.ts";
import { usePlayStore } from "../../../state/play.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import PlayZone from "../play-zone/PlayZone.tsx";



/**
 * @description
 * The game's screen in the preview, whole and as large as the window leaves it room, in the middle of that room.
 * It is painted straight from the stores, and renders again only when what can be selected on it is something else, never as the pointer moves.
 * It has the focus as the preview opens, so that the Tab key goes to the first thing that can be clicked, and on through the others
 * in the order they are read in.
 *
 * @returns The rendered screen
 */
function PlayScreen(): JSX.Element {
  const { roomRef, boardRef, hostRef } = usePlay();
  const screen = useViewStore(state => state.screen);
  const zones = usePlayStore(state => state.zones);
  const isSelecting = usePlayStore(state => state.isSelecting);
  const showsAreas = usePlayStore(state => state.showsAreas);
  const count = isSelecting ? zones.filter(zone => zone.place !== null).length : 0;
  const id = useId();

  return (
    <div className="flex min-h-0 flex-1 px-4">
      <div ref={roomRef} className="relative min-w-0 flex-1">
        <div
          ref={boardRef}
          role="group"
          aria-label="The game's screen"
          aria-describedby={id}
          data-slot="play-board"
          data-first-focus
          tabIndex={-1}
          className="absolute cursor-default touch-none overflow-hidden ring-1 ring-border outline-none"
        >
          <div ref={hostRef} className="absolute inset-0" />

          {zones.map(zone => <PlayZone key={zone.id} zone={zone} screen={screen} isLive={isSelecting} isShown={showsAreas} />)}

          <p id={id} hidden>
            {count === 0 ? "Nothing on it can be clicked." : `${count === 1 ? "1 TextDraw" : `${count} TextDraws`} on it can be clicked. The Tab key goes from one to the next, and Enter clicks.`}
          </p>
        </div>
      </div>
    </div>
  );
}

export default PlayScreen;
