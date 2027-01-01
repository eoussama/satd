import { t } from "@satd/language";
import { REPOSITORY_URL } from "./about.const.ts";



/**
 * @description
 * What a link of the about section is called, and where it goes
 */
interface IAboutLink {

  /**
   * @description
   * What the link is called
   */
  readonly title: string;

  /**
   * @description
   * What is found there, in a few words
   */
  readonly hint: string;

  /**
   * @description
   * Where the link goes
   */
  readonly url: string;
}

/**
 * @description
 * The references the editor is built from: three that are checked against the game's own files and code, and the one of its own text format
 */
export const REFERENCE_LINKS: ReadonlyArray<IAboutLink> = [
  { title: t("reference.howTheGameDrawsATextdraw"), hint: t("reference.theRulesTheEditorDrawsByFrom"), url: `${REPOSITORY_URL}/blob/master/docs/rendering.md` },
  { title: t("reference.textdrawsFromTheScriptsSide"), hint: t("reference.theNativesOfSaMpAndOpen"), url: `${REPOSITORY_URL}/blob/master/docs/scripting.md` },
  { title: t("reference.theGameFilesTheEditorReads"), hint: t("reference.theFontFilesAndTextureDictionariesAnd"), url: `${REPOSITORY_URL}/blob/master/docs/assets.md` },
  { title: t("reference.textdrawsWrittenAsText"), hint: t("reference.theFormatOfTheTextBesideThe"), url: `${REPOSITORY_URL}/blob/master/docs/dsl.md` },
];
