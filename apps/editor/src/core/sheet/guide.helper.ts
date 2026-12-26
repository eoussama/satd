import type { TNullable } from "@eoussama/core";

import guide from "../../../../../docs/ai.md?raw";



/**
 * @description
 * Make what is pasted in an AI chat for it to write screens as text: the guide of docs/ai.md, which stands by itself,
 * and behind it the text of the screen the user works on, when there is one, for the chat to change it.
 *
 * @param text - The text of the document, or null when it holds nothing worth telling of
 * @returns The guide
 */
export function buildGuide(text: TNullable<string>): string {
  return text === null
    ? guide
    : `${guide.trimEnd()}

## The screen as it is now

This is the whole text of the screen the person is working on. Change it as they ask, and answer with all of it.

\`\`\`text
${text.trimEnd()}
\`\`\`
`;
}
