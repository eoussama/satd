import type { TNullable } from "@eoussama/core";

import type { IPaintedShot, IShotRequest } from "../core/types/shot.type.ts";



/**
 * @description
 * The painter that stands in for the worker in a test: what a test puts here paints every picture that is asked for.
 * The test environment starts no worker, so a test that exports a picture mocks the module that would start one,
 * and has it hand this painter over.
 */
export const TEST_PAINTER: { current: TNullable<(request: IShotRequest, signal: AbortSignal) => Promise<IPaintedShot>> } = { current: null };

/**
 * @description
 * Paint a picture with the painter a test put in place of the worker
 *
 * @param request - What the picture is painted from
 * @param signal - Told when the picture is no longer wanted
 * @returns A promise that settles with what the painter gives
 */
export async function paintInTest(request: IShotRequest, signal: AbortSignal): Promise<IPaintedShot> {
  if (TEST_PAINTER.current === null) {
    throw new Error("The test asked for a picture before it put a painter in place of the worker");
  }

  return TEST_PAINTER.current(request, signal);
}
