import help from "./help/en.json" with { type: "json" };
import { speak, speakHelp } from "./helpers/text.helper.ts";
import english from "./texts/en.json" with { type: "json" };



/*
 * Speaks English from the start, for what runs without a page that picks a language: the tests, and whatever else uses the packages by themselves.
 */
speak({ language: "en", texts: english });
speakHelp(help);
