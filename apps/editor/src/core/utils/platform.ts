import type { TPlatform } from "@satd/keymap";

import { toPlatform } from "@satd/keymap";



/**
 * @description
 * Tell the kind of platform the editor runs on, which decides the key mod stands for and how a shortcut is written.
 * The browser is asked each time, for the name of its platform where it gives one the newer way, and the older way otherwise.
 *
 * @returns The kind of the platform
 */
export function getPlatform(): TPlatform {
  const { userAgentData, platform } = navigator as Navigator & { userAgentData?: { platform?: string } };

  return toPlatform(userAgentData?.platform ?? platform);
}
