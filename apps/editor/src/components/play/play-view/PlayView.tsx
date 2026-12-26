import type { JSX } from "react";

import PlayBar from "../play-bar/PlayBar.tsx";
import PlayNotice from "../play-notice/PlayNotice.tsx";
import PlayScreen from "../play-screen/PlayScreen.tsx";
import PlayWords from "../play-words/PlayWords.tsx";



/**
 * @description
 * What the preview shows: a bar with what is switched in it and the way back, the game's screen as large as it goes,
 * and under it what the script has to do with the selection
 *
 * @returns The rendered preview
 */
function PlayView(): JSX.Element {
  return (
    <>
      <PlayBar />
      <PlayNotice />
      <PlayScreen />
      <PlayWords />
    </>
  );
}

export default PlayView;
