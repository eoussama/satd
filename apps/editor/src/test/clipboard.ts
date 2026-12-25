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
}

/**
 * @description
 * Give the test environment a clipboard, for the length of a test. What a browser would refuse, this one refuses when told to.
 *
 * @returns The clipboard, empty and with everything allowed
 */
export function giveClipboard(): ITestClipboard {
  const clipboard: ITestClipboard = { text: "", allows: true };

  vi.stubGlobal("navigator", {
    platform: navigator.platform,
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
