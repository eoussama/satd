import type { IShotRequest, TShotReply } from "../types/shot.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { paintShot } from "./paint.helper.ts";



/*
 * The worker a picture of the game's screen is painted in, off the page, which a large one would hold up for seconds.
 * It is started for one picture, answers with it, and is let go of. One that is no longer wanted is stopped in the middle.
 */

globalThis.addEventListener("message", (event: MessageEvent<IShotRequest>) => {
  const reply = (message: TShotReply, transfer: Array<Transferable> = []): void => globalThis.postMessage(message, { transfer });

  void tryCatch(async () => paintShot(event.data)).then(([error, painted]) => {
    if (error === null) {
      reply({ painted }, [painted.png.buffer]);
    }
    else {
      reply({ failure: toError(error).message });
    }
  });
});
