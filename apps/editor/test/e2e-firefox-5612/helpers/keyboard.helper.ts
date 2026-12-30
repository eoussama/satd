import type { CDPSession, Page } from "@playwright/test";



/*
 * How the end-to-end tests type the way the keyboards of other systems do. Playwright presses the keys of a US keyboard,
 * and none of them types what a Mac types with Option held, what AltGr types, or what a dead key or an input method composes.
 * The events come from the browser itself here, with what each system has it tell of them.
 */

/**
 * @description
 * What the browser is told of each system it is to be on: the name of the platform, the older way and the newer one
 */
const PLATFORMS = { mac: ["MacIntel", "macOS"], windows: ["Win32", "Windows"], linux: ["Linux x86_64", "Linux"] } as const;

/**
 * @description
 * A system whose keyboard is typed on
 */
export type TSystem = keyof typeof PLATFORMS;

/**
 * @description
 * What stands for each key that is held, as the browser is told of it
 */
const HELD = { none: 0, alt: 1, control: 2, altGr: 3, shift: 8 } as const;

/**
 * @description
 * The session each page is typed on through
 */
const sessions = new WeakMap<Page, CDPSession>();

/**
 * @description
 * Have the page be on a system. It is to be told before the page is opened.
 *
 * @param page - The page
 * @param system - The system
 * @returns A promise that settles once the next page is on it
 */
export async function beOnSystem(page: Page, system: TSystem): Promise<void> {
  const [platform, name] = PLATFORMS[system];

  await page.addInitScript(`
    Object.defineProperty(Navigator.prototype, "platform", { get: () => ${JSON.stringify(platform)} });
    Object.defineProperty(Navigator.prototype, "userAgentData", { get: () => ({ platform: ${JSON.stringify(name)}, brands: [], mobile: false }) });
    addEventListener("keydown", event => { window.__kept = event.defaultPrevented; });
  `);
}

/**
 * @description
 * Find the session a page is typed on through
 *
 * @param page - The page
 * @returns A promise that settles with the session
 */
async function findSession(page: Page): Promise<CDPSession> {
  const session = sessions.get(page) ?? await page.context().newCDPSession(page);

  sessions.set(page, session);

  return session;
}

/**
 * @description
 * Press a key that types something, with others held, and have the character typed unless the page keeps the key for itself,
 * as a browser does
 *
 * @param page - The page
 * @param key - What the key types
 * @param code - The place of the key on the keyboard
 * @param held - What is held with it, nothing unless given. AltGr is told as Windows can tell it: as Control and Alt together.
 * @returns A promise that settles once it is pressed
 */
export async function pressKey(page: Page, key: string, code: string, held: keyof typeof HELD = "none"): Promise<void> {
  const session = await findSession(page);
  const modifiers = HELD[held];

  await session.send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, modifiers });

  if (await page.evaluate<boolean>("window.__kept") === false) {
    await session.send("Input.dispatchKeyEvent", { type: "char", key, code, text: key });
  }

  await session.send("Input.dispatchKeyEvent", { type: "keyUp", key, code, modifiers });
}

/**
 * @description
 * Type a text on a keyboard with other keys held for some of it
 *
 * @param page - The page
 * @param text - The text
 * @param special - The place and the held keys of each character that is not typed by a key alone
 * @returns A promise that settles once it is typed
 */
export async function typeAs(page: Page, text: string, special: Readonly<Record<string, readonly [code: string, held: keyof typeof HELD]>>): Promise<void> {
  for (const character of text) {
    const [code, held] = special[character] ?? [];

    if (code === undefined) {
      await page.keyboard.type(character);
    }
    else {
      await pressKey(page, character, code, held);
    }
  }
}

/**
 * @description
 * Compose something, as a dead key of a Mac and an input method do: what shows meanwhile, and then what comes of it
 *
 * @param page - The page
 * @param steps - What shows while it is composed, one after the other
 * @param result - What comes of it
 * @returns A promise that settles once it is composed
 */
export async function compose(page: Page, steps: ReadonlyArray<string>, result: string): Promise<void> {
  const session = await findSession(page);

  for (const step of steps) {
    await session.send("Input.imeSetComposition", { text: step, selectionStart: step.length, selectionEnd: step.length });
  }

  await session.send("Input.insertText", { text: result });
}

/**
 * @description
 * Paste a text where the focus is, with the keys
 *
 * @param page - The page
 * @param text - The text
 * @returns A promise that settles once the keys were pressed
 */
export async function paste(page: Page, text: string): Promise<void> {
  await page.evaluate(`navigator.clipboard.writeText(${JSON.stringify(text)})`);
  await page.keyboard.press("ControlOrMeta+v");
}
