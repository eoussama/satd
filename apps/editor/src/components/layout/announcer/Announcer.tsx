import type { JSX } from "react";

import { useAnnounceStore } from "../../../state/announce.state.ts";



/**
 * @description
 * What a screen reader is told of beside what has the focus, out of sight: the last few things that were said, politely.
 * Each thing that is said is a paragraph that is added, so that the same words said twice are heard twice.
 *
 * @returns The rendered words
 */
function Announcer(): JSX.Element {
  const said = useAnnounceStore(state => state.said);

  return (
    <div data-slot="announcer" aria-live="polite" className="sr-only">
      {said.map(({ id, message }) => <p key={id}>{message}</p>)}
    </div>
  );
}

export default Announcer;
