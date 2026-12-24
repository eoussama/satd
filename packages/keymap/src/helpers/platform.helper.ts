import type { TPlatform } from "../enums/index.ts";

import { EPlatform } from "../enums/index.ts";



/**
 * @description
 * Tell the kind of a platform from the name a browser gives it,
 * such as "MacIntel", "iPhone" or "macOS" for Apple's, and "Win32" or "Linux x86_64" for the others.
 * A name that is not one of Apple's, the empty one included, is taken for one of the others.
 *
 * @param name - The name of the platform, as navigator.platform or navigator.userAgentData.platform gives it
 * @returns The kind of the platform
 */
export function toPlatform(name: string): TPlatform {
  return /^(?:mac|iphone|ipad|ipod|ios)/i.test(name) ? EPlatform.APPLE : EPlatform.OTHER;
}
