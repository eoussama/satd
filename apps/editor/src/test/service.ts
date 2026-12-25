import type { TNullable } from "@eoussama/core";

import type { IGameService } from "../core/types/game.type.ts";



/**
 * @description
 * The service that stands in for the worker in a test: what a test puts here is what the editor asks for the game.
 * The test environment starts no worker, so a test that reads a game mocks the module that would start one,
 * and has it hand this service over.
 */
export const TEST_SERVICE: { current: TNullable<IGameService> } = { current: null };

/**
 * @description
 * Get the service a test put in place of the worker
 *
 * @returns The service
 */
export function getTestService(): IGameService {
  if (TEST_SERVICE.current === null) {
    throw new Error("The test asked for the game before it put a service in place of the worker");
  }

  return TEST_SERVICE.current;
}
