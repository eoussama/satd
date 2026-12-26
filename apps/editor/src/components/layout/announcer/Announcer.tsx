import type { JSX } from "react";

import { useAnnounceStore } from "../../../state/announce.state.ts";



/**
 * @description
 * What a screen reader is told of beside what has the focus, out of sight: the last thing that was said, politely.
 * Each thing that is said is a paragraph of its own, so that the same words said twice are heard twice.
 *
 * @returns The rendered words
 */
function Announcer(): JSX.Element {
  const message = useAnnounceStore(state => state.message);
  const count = useAnnounceStore(state => state.count);

  return (
    <div data-slot="announcer" aria-live="polite" className="sr-only">
      {message !== "" && <p key={count}>{message}</p>}
    </div>
  );
}

export default Announcer;
