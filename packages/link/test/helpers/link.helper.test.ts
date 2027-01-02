import { parseSheet, printSheet } from "@satd/dsl";
import { TEMPLATES } from "@satd/template";
import { describe, expect, it } from "vitest";
import { createLink, createLockedLink, ELinkForm, ELinkProblem, LINK_EASY_LENGTH, LINK_MARK, LINK_MAX_LENGTH, LINK_TEXT_MAX_LENGTH, openLink, readLink } from "../../src/index.ts";



const ADDRESS = "https://satd.ouss.es/";

const TEXT = "@name \"Hello\";\n\nhello {\n  text: \"Hello\";\n  position: 320 120;\n  alignment: center;\n}\n";

/**
 * @description
 * A link to that screen, as the first version that made links made it, and the same with the password "open sesame".
 * People have such links in their messages: whatever is changed here, these open.
 */
const OLD_LINK = "https://satd.ouss.es/#screen=1Xh4rg5ZfHqk5OfnAcOPKADHA7oc6FSaDw71YbK_lAgA";
const OLD_LOCKED_LINK = "https://satd.ouss.es/#screen=2yJXErtDapnXVZGYjLR6Svn5gastU57IMVCgiQaN95_wMyk40vWrTwOs01NBcdxuidUIVhFGuMBZT_FxORmTHKZOdynD0avulwLMd-A";

/**
 * @description
 * Open a link whole
 *
 * @param link - The link
 * @param password - The password
 * @returns What came of it
 */
async function open(link: string, password?: string): Promise<unknown> {
  const [error, screen] = readLink(link);

  return error === null && screen !== null ? openLink(screen, password) : [error, screen];
}

describe("createLink", () => {
  it.each(TEMPLATES.map(({ id, sheet }) => [id, sheet] as const))("should put the template %s into a link that goes everywhere, and have all of it back", async (_, sheet) => {
    const link = createLink(ADDRESS, sheet);

    expect(link.length).toBeLessThan(LINK_EASY_LENGTH);
    expect(link).toMatch(/^https:\/\/satd\.ouss\.es\/#screen=1[\w-]+$/);
    const [error, text] = await open(link) as readonly [unknown, string];

    expect(error).toBeNull();
    expect(printSheet(parseSheet(text).document)).toBe(sheet);
  });

  it("should leave out what stands behind the # of the address, and keep the rest of it", () => {
    expect(createLink("http://localhost:5173/?x=1#screen=1abc", TEXT).split("1e", 1)[0]).toMatch(/^http:\/\/localhost:5173\/\?x=1#screen=1/);
    expect(createLink("http://localhost:5173/?x=1#screen=1abc", TEXT).split("#")).toHaveLength(2);
  });

  it("should open what was linked to long ago", async () => {
    expect(await open(OLD_LINK)).toEqual([null, TEXT]);
    expect(await open(OLD_LOCKED_LINK, "open sesame")).toEqual([null, TEXT]);
  });
});

describe("createLockedLink", () => {
  it("should only open with its password, and say so", async () => {
    const link = await createLockedLink(ADDRESS, TEXT, "hunter2");

    expect(readLink(link)).toMatchObject([null, { form: ELinkForm.LOCKED }]);
    expect(await open(link, "hunter2")).toEqual([null, TEXT]);
    expect(await open(link, "hunter3")).toMatchObject([{ problem: ELinkProblem.WRONG_PASSWORD }, null]);
    expect(await open(link)).toMatchObject([{ problem: ELinkProblem.WRONG_PASSWORD }, null]);
  });
});

describe("readLink", () => {
  const link = createLink(ADDRESS, TEXT);

  it("should find no screen in a link to something else", () => {
    for (const other of ["", ADDRESS, `${ADDRESS}#`, `${ADDRESS}#about`, `${ADDRESS}?screen=1abc`]) {
      expect(readLink(other)).toEqual([null, null]);
    }
  });

  it("should take one from the # on, and leave out what a chat put behind it", async () => {
    for (const other of [link.slice(link.indexOf("#")), `${link})`, `${link}.`, `${link}>`, `${link} `, `${link}&utm_source=x`, `${link}%20`]) {
      expect(await open(other)).toEqual([null, TEXT]);
    }
  });

  it("should say what is wrong with one", async () => {
    expect(await open(link.slice(0, -5))).toMatchObject([{ problem: ELinkProblem.DAMAGED }, null]);
    expect(await open(link.toLowerCase())).toMatchObject([{ problem: ELinkProblem.DAMAGED }, null]);
    expect(await open(`${ADDRESS}${LINK_MARK}`)).toMatchObject([{ problem: ELinkProblem.DAMAGED }, null]);
    expect(await open(`${ADDRESS}${LINK_MARK}1`)).toMatchObject([{ problem: ELinkProblem.DAMAGED }, null]);
    expect(await open(link.replace("=1", "=3"))).toMatchObject([{ problem: ELinkProblem.UNKNOWN_FORM }, null]);
    expect(await open(`${ADDRESS}${LINK_MARK}1${"A".repeat(LINK_MAX_LENGTH)}`)).toMatchObject([{ problem: ELinkProblem.TOO_LARGE }, null]);
  });

  it("should refuse a small link that makes too much of itself", async () => {
    const large = createLink(ADDRESS, "a".repeat(LINK_TEXT_MAX_LENGTH + 1));

    expect(large.length).toBeLessThan(LINK_MAX_LENGTH);
    expect(await open(large)).toMatchObject([{ problem: ELinkProblem.TOO_LARGE }, null]);
  });
});
