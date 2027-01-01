import type { ISpoken } from "@satd/language";
import type { IShotRequest, TShotReply } from "../types/shot.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { speak } from "@satd/language";
import { paintShot } from "./paint.helper.ts";



/*
 * The worker a picture of the game's screen is painted in, off the page, which a large one would hold up for seconds.
 * It is started for one picture, answers with it, and is let go of. One that is no longer wanted is stopped in the middle.
 */

globalThis.addEventListener("message", ({ data }: MessageEvent<ISpoken | IShotRequest>) => {
  if ("texts" in data) {
    speak(data);

    return;
  }

  const reply = (message: TShotReply, transfer: Array<Transferable> = []): void => globalThis.postMessage(message, { transfer });

  void tryCatch(async () => paintShot(data)).then(([error, painted]) => {
    if (error === null) {
      reply({ painted }, [painted.png.buffer]);
    }
    else {
      reply({ failure: toError(error).message });
    }
  });
});
