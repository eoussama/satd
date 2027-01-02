/*
 * What stands in for @opentelemetry/api, which the package of the protocol brings in: its server can tell another program of every call, for that one to measure them.
 * This server tells nobody of anything, so none of that is in it. Each of these does nothing and says that nobody listens, as the package's own do where nothing was set up.
 */

/**
 * @description
 * The names of what the calls would be told of with
 */
export const SpanKind = { INTERNAL: 0, SERVER: 1, CLIENT: 2 } as const;
export const SpanStatusCode = { UNSET: 0, OK: 1, ERROR: 2 } as const;

/**
 * @description
 * What a call is told of in, which holds nothing
 */
const NOWHERE = {};

/**
 * @description
 * What would be told of a call
 */
const SPAN = {
  isRecording: () => false,
  spanContext: () => ({ traceId: "", spanId: "", traceFlags: 0 }),
  setAttribute: () => SPAN,
  setAttributes: () => SPAN,
  addEvent: () => SPAN,
  setStatus: () => SPAN,
  updateName: () => SPAN,
  recordException: () => undefined,
  end: () => undefined,
};

/**
 * @description
 * What would measure the calls
 */
const METER = { createHistogram: () => ({ record: () => undefined }), createCounter: () => ({ add: () => undefined }) };

/**
 * @description
 * What a call would be told of in, which holds nothing
 */
export const context = { active: () => NOWHERE, with: <T>(_context: unknown, run: () => T): T => run() };
export const defaultTextMapSetter = { set: () => undefined };
export const metrics = { getMeter: () => METER, getMeterProvider: () => ({ getMeter: () => METER }) };
export const propagation = { extract: () => NOWHERE, inject: () => undefined };
export const trace = { getSpan: () => undefined, getSpanContext: () => undefined, getTracer: () => ({ startSpan: () => SPAN, startActiveSpan: (_name: string, ...rest: ReadonlyArray<unknown>): unknown => (rest.at(-1) as (span: typeof SPAN) => unknown)(SPAN) }), setSpan: () => NOWHERE };

/**
 * @description
 * Check if something would be told of under a name that was handed over
 *
 * @returns False, always
 */
export function isSpanContextValid(): boolean {
  return false;
}
