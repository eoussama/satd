import { createLink, createLockedLink, LINK_EASY_LENGTH, LINK_MAX_LENGTH } from "@satd/link";
import * as z from "zod/v4";
import { EDITOR_ADDRESS } from "../consts/index.ts";
import { openInBrowser } from "../core/browser.helper.ts";
import { SOURCE } from "../core/schema.helper.ts";
import { readScreen } from "../core/screen.helper.ts";
import { createTool } from "./create.helper.ts";



/**
 * @description
 * Opens a screen in the editor, and gives the link to it
 */
export const openTool = createTool({
  name: "open_in_editor",
  title: "Open in the editor",
  description: "Open a screen in SATD, the editor in the person's browser, where they can see it, change it by hand and export it. You also get its link, which holds the whole screen and can be sent to anyone: nothing is uploaded. What they change there does not come back by itself. They save it as text from its Export menu.",
  input: z.object({
    ...SOURCE,
    password: z.string().min(1).optional().describe("A password without which the link does not open. Only when the person asks for one. Nobody can find it out later."),
    browser: z.boolean().default(true).describe("Whether the browser is opened. Say false when the person only wants the link."),
  }),
  isReading: false,
  run: async (given) => {
    const { document, text } = await readScreen(given);

    if (document.textdraws.length === 0) {
      throw new Error("There is no TextDraw in it, so there is nothing to open.");
    }

    const link = given.password === undefined ? createLink(EDITOR_ADDRESS, text) : await createLockedLink(EDITOR_ADDRESS, text, given.password);

    if (link.length > LINK_MAX_LENGTH) {
      throw new Error(`The screen is too large for a link. Save it as a .tds file, and have the person open that with "Open file" in ${EDITOR_ADDRESS}.`);
    }

    const isOpened = given.browser && await openInBrowser(link);

    return {
      text: [
        ...given.browser ? [isOpened ? "The browser was asked to open it." : "No browser could be opened from here. Give the person the link."] : [],
        ...link.length > LINK_EASY_LENGTH ? [`The link has ${link.length} characters. Some chats cut one of more than ${LINK_EASY_LENGTH} off: there the .tds file is the better thing to send.`] : [],
        link,
      ].join("\n\n"),
      picture: null,
    };
  },
});
