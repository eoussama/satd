import type { IAheadKey } from "../core/types/ahead.type.ts";



/**
 * @description
 * Make key presses that came before what they are for was there, each a short one with nothing held
 *
 * @param keys - What the keys are, as a browser names them
 * @returns The presses
 */
export function pressAhead(...keys: ReadonlyArray<string>): ReadonlyArray<IAheadKey> {
  return keys.map(key => ({ key, code: /^[a-z]$/.test(key) ? `Key${key.toUpperCase()}` : key, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, modifierAltGraph: false, repeat: false }));
}
