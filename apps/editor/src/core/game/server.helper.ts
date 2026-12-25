import type { TGameReply, TGameRequest } from "../types/game-channel.type.ts";
import type { IGameService } from "../types/game.type.ts";

import { toError, tryCatch } from "@eoussama/core";
import { EGameCall } from "../enums/game-call.enum.ts";



/**
 * @description
 * Have a service answer the requests of the page, on the worker's side of the channel between the two.
 * Each request is handed to the service, and what the service gives is sent back under the number of the request.
 * A reading says how far it is as it goes. A request that fails is answered with why, and the worker goes on.
 *
 * @param service - The service that reads the game
 * @param reply - Sends a message back to the page
 * @returns Takes a request of the page, and settles once it is answered
 */
export function serveGame(service: IGameService, reply: (message: TGameReply) => void): (request: TGameRequest) => Promise<void> {
  /**
   * @description
   * Hand a request to the service
   *
   * @param request - The request
   * @returns A promise that settles with what the service gives for it
   */
  const answer = async (request: TGameRequest): Promise<unknown> => {
    switch (request.call) {
      case EGameCall.READ:
        return service.read(request.files, request.reading, progress => reply({ id: request.id, progress }));

      case EGameCall.RESTORE:
        return service.restore();

      case EGameCall.FORGET:
        return service.forget();

      case EGameCall.TEXTURES:
        return service.textures(request.needs);

      case EGameCall.LIBRARY:
        return service.library(request.library);

      case EGameCall.THUMBNAIL:
        return service.thumbnail(request.library, request.texture, request.size);
    }
  };

  return async (request: TGameRequest): Promise<void> => {
    const [error, result] = await tryCatch<Error, unknown>(async () => answer(request));

    reply(error === null ? { id: request.id, result } : { id: request.id, failure: toError(error).message });
  };
}
