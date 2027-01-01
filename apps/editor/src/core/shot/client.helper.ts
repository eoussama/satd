import type { IPaintedShot, IShotRequest, TShotReply } from "../types/shot.type.ts";

import { toError } from "@eoussama/core";
import { getSpoken, t } from "@satd/language";



/**
 * @description
 * What a painting fails with when its worker breaks down without a word, as one does that runs out of memory
 */
const STOPPED = t("shot.theWorkerThatPaintsItStoppedAs");

/**
 * @description
 * Have a picture of the game's screen painted in a worker, so that the page goes on while it is.
 * Each picture has a worker of its own, which is let go of with all it held once the picture is there, or is no longer wanted.
 *
 * @param request - What the picture is painted from. The picture it is laid over is handed to the worker, and is gone from the page.
 * @param signal - Told when the picture is no longer wanted
 * @returns A promise that settles with the picture, or rejects with why there is none
 */
export async function paintInWorker(request: IShotRequest, signal: AbortSignal): Promise<IPaintedShot> {
  signal.throwIfAborted();

  const worker = new Worker(new URL("./shot.worker.ts", import.meta.url), { type: "module" });

  return new Promise<IPaintedShot>((resolve, reject) => {
    worker.addEventListener("message", (event: MessageEvent<TShotReply>) => {
      if ("painted" in event.data) {
        resolve(event.data.painted);
      }
      else {
        reject(new Error(event.data.failure));
      }
    });

    worker.addEventListener("error", (event: ErrorEvent) => {
      // A worker whose file could not be fetched says nothing of why, not even an empty message.
      const said: unknown = event.message;

      reject(new Error(typeof said === "string" && said !== "" ? said : STOPPED));
    });

    signal.addEventListener("abort", () => reject(toError(signal.reason)), { once: true });

    const image = request.backdrop?.image ?? null;

    worker.postMessage(getSpoken());
    worker.postMessage(request, { transfer: image === null ? [] : [image] });
  }).finally(() => worker.terminate());
}
