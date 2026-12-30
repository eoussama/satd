import { vi } from "vitest";



/**
 * @description
 * A clipboard for the tests, in place of the one of a browser
 */
export interface ITestClipboard {

  /**
   * @description
   * What it holds
   */
  text: string;

  /**
   * @description
   * Whether the browser lets the page write to it and read from it
   */
  allows: boolean;

  /**
   * @description
   * Whether the browser has a permission for it that can be looked up, and does not ask each time with a button of its own instead
   */
  hasPermission: boolean;
}

/**
 * @description
 * Give the test environment a clipboard, for the length of a test. What a browser would refuse, this one refuses when told to.
 *
 * @returns The clipboard, empty and with everything allowed
 */
export function giveClipboard(): ITestClipboard {
  const clipboard: ITestClipboard = { text: "", allows: true, hasPermission: true };

  vi.stubGlobal("navigator", {
    platform: navigator.platform,
    permissions: {
      query: async (): Promise<Pick<PermissionStatus, "state">> => {
        if (!clipboard.hasPermission) {
          throw new TypeError("'clipboard-read' is not a valid value for enumeration PermissionName.");
        }

        return { state: clipboard.allows ? "granted" : "denied" };
      },
    },
    clipboard: {
      writeText: async (text: string): Promise<void> => {
        if (!clipboard.allows) {
          throw new DOMException("Write permission denied.", "NotAllowedError");
        }

        clipboard.text = text;
      },
      readText: async (): Promise<string> => {
        if (!clipboard.allows) {
          throw new DOMException("Read permission denied.", "NotAllowedError");
        }

        return clipboard.text;
      },
    },
  });

  return clipboard;
}
