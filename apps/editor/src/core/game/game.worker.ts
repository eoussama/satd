import type { ISpoken } from "@satd/language";
import type { TGameRequest } from "../types/game-channel.type.ts";

import { speak } from "@satd/language";
import { serveGame } from "./server.helper.ts";
import { createGameService } from "./service.helper.ts";



/*
 * The worker the user's game is read in: the files are read, hashed, parsed and decoded here, off the page,
 * so that reading a folder or decoding a texture never makes the canvas stutter.
 * It is the service and nothing else: each request of the page is handed to it, and what it gives is sent back.
 */

const serve = serveGame(createGameService(), message => globalThis.postMessage(message));

globalThis.addEventListener("message", ({ data }: MessageEvent<ISpoken | TGameRequest>) => {
  if ("texts" in data) {
    speak(data);
  }
  else {
    void serve(data);
  }
});
