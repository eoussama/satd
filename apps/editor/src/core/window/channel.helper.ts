import type { TNullable } from "@eoussama/core";

import type { TWindowNote } from "../types/window.type.ts";

import { tryCatchSync } from "@eoussama/core";
import { WINDOW_CHANNEL } from "../consts/window.const.ts";
import { createId } from "../utils/id.ts";



/**
 * @description
 * What this window is called by when another one answers it. It is made up as the window opens, and kept nowhere.
 */
export const WINDOW_ID = createId();

/**
 * @description
 * The channel to the other windows, once it was needed, or null before that and in a browser that has none
 */
let channel: TNullable<BroadcastChannel> = null;

/**
 * @description
 * Open the channel to the other windows, or hand back the one that is open
 *
 * @returns The channel, or null in a browser that has none
 */
function openChannel(): TNullable<BroadcastChannel> {
  if (channel === null) {
    const [, opened] = tryCatchSync<Error, BroadcastChannel>(() => new BroadcastChannel(WINDOW_CHANNEL));

    channel = opened;
  }

  return channel;
}

/**
 * @description
 * Tell the other windows of the editor something. A window never hears what it says itself, and with no other window no one does.
 *
 * @param note - What to tell them
 */
export function tellWindows(note: TWindowNote): void {
  openChannel()?.postMessage(note);
}

/**
 * @description
 * Listen to what the other windows of the editor say
 *
 * @param listener - Told of each thing they say
 * @returns Stops the listening
 */
export function listenToWindows(listener: (note: TWindowNote) => void): () => void {
  const open = openChannel();

  /**
   * @description
   * Hand what another window said to the listener
   *
   * @param event - The message, as the browser tells of it
   */
  const onMessage = (event: MessageEvent<TWindowNote>): void => {
    listener(event.data);
  };

  open?.addEventListener("message", onMessage);

  return () => open?.removeEventListener("message", onMessage);
}

/**
 * @description
 * Close the channel to the other windows. It opens again the next time it is needed.
 */
export function closeChannel(): void {
  channel?.close();
  channel = null;
}
