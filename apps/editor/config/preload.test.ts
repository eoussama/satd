import type { IndexHtmlTransformHook, Plugin } from "vite";

import type { TChunks } from "./preload.ts";

import { existsSync } from "node:fs";
import { join } from "node:path";

import { LINK_MARK } from "@satd/link";
import { describe, expect, it } from "vitest";

import { FIRST_FILES, LINK_START, listNeeded, preload, SHOWN_FILES, START_FILES, writePreload } from "./preload.ts";



/**
 * @description
 * A build in which the setup and the properties have a file in common, and a file each that the editor starts with as well
 */
const CHUNKS: TChunks = {
  "assets/page.js": { imports: [], moduleIds: ["/satd/apps/editor/src/main.tsx"] },
  "assets/editor-door.js": { imports: ["assets/index.js"], moduleIds: [], facadeModuleId: "/satd/apps/editor/src/editor.tsx" },
  "assets/index.js": { imports: ["assets/libraries.js", "assets/page.js"], moduleIds: ["/satd/apps/editor/src/editor.tsx"] },
  "assets/texts-en-abcdefgh.js": { imports: [], moduleIds: ["/satd/packages/language/src/texts/en.json"] },
  "assets/texts-pt-BR-ab_d-fgh.js": { imports: [], moduleIds: ["/satd/packages/language/src/texts/pt-BR.json"] },
  "assets/libraries.js": { imports: [], moduleIds: ["/satd/node_modules/react/index.js"] },
  "assets/Setup.js": { imports: ["assets/libraries.js", "assets/Dot.js"], moduleIds: [`/satd/apps/editor/src/${FIRST_FILES[0]}`] },
  "assets/Dot.js": { imports: ["assets/index.js", "assets/Setup.js"], moduleIds: ["/satd/apps/editor/src/components/Dot.tsx"] },
  "assets/start.js": { imports: [], moduleIds: [`/satd/apps/editor/src/${START_FILES[0]}`] },
  "assets/shown.js": { imports: ["assets/Dot.js"], moduleIds: SHOWN_FILES.map(file => `/satd/apps/editor/src/${file}`) },
};

/**
 * @description
 * Run the script of the page in a browser
 *
 * @param kept - What the browser kept, by what it kept it under, or an error for one that does not say
 * @param lang - The language the page is marked with
 * @param hash - What the address of the page ends with
 * @returns The files the page asks for ahead
 */
function run(kept: Error | Readonly<Record<string, unknown>>, lang: string = "en", hash: string = ""): Array<unknown> {
  const [, script = ""] = /<script>([\s\S]*?)<\/script>/.exec(writePreload(["assets/a.js", "assets/b.js"], ["assets/d.js"], ["assets/c.js"], { "en": "./en.js", "pt-BR": "./pt.js" })) ?? [];
  const links: Array<Record<string, unknown>> = [];
  const page = { documentElement: { lang }, createElement: () => ({}), head: { append: (link: Record<string, unknown>) => void links.push(link) } };

  /**
   * @description
   * Hand over what the browser keeps, as the page reads it
   *
   * @returns What it keeps, by its keys
   */
  const read = (): object => {
    if (kept instanceof Error) {
      throw kept;
    }

    return Object.defineProperty(Object.fromEntries(Object.entries(kept).map(([key, value]) => [key, JSON.stringify(value)])), "getItem", {
      value(this: Readonly<Record<string, string>>, key: string) {
        return this[key] ?? null;
      },
    });
  };

  // The script is run as the page runs it: as text of its own, with nothing of the editor within its reach.
  // eslint-disable-next-line no-new-func
  new Function("window", "document", `with (window) {${script}}`)(Object.defineProperty({ sessionStorage: { getItem: () => null }, location: { hash } }, "localStorage", { get: read }), page);

  expect(links.every(link => link.rel === "modulepreload" && link.crossOrigin === "")).toBe(true);

  return links.map(link => link.href);
}

/**
 * @description
 * What is there in any case
 */
const STARTS: ReadonlyArray<string> = ["main.tsx", "editor.tsx"];

describe("what the page asks for along with the editor", () => {
  it("should be made of files there are", () => {
    expect([...SHOWN_FILES, ...START_FILES, ...FIRST_FILES].filter(file => !existsSync(join(import.meta.dirname, "../src", file)))).toEqual([]);
  });

  it("should be each file of a part once, and none the editor starts with", () => {
    expect(listNeeded(FIRST_FILES, CHUNKS, STARTS)).toEqual(["assets/Setup.js", "assets/Dot.js"]);
    expect(listNeeded(SHOWN_FILES, CHUNKS, STARTS)).toEqual(["assets/shown.js", "assets/Dot.js", "assets/Setup.js"]);
  });

  it("should stop a build that has no file for a part", () => {
    expect(() => listNeeded(["core/gone.ts"], CHUNKS, STARTS)).toThrow("core/gone.ts");
  });

  it("should go by whether the editor was in the browser before", () => {
    expect(run({})).toEqual(["./assets/c.js", "./en.js"]);
    expect(run({ other: 1 })).toEqual(["./assets/c.js", "./en.js"]);
    expect(run({ "other": 1, "satd.settings": {}, "satd.project": "a", "satd.tabs": { tabs: [{ id: "a" }] } })).toEqual(["./assets/a.js", "./assets/b.js", "./en.js"]);
  });

  it("should go by whether the start page shows, which is not over the screen of a link", () => {
    expect(LINK_START).toBe(LINK_MARK);

    const tabs = [{ id: "a" }, { id: "b", isStart: true }];

    expect(run({ "satd.settings": {} })).toEqual(["./assets/d.js", "./en.js"]);
    expect(run({ "satd.project": "b", "satd.tabs": { tabs } })).toEqual(["./assets/d.js", "./en.js"]);
    expect(run({ "satd.project": "a" })).toEqual(["./assets/a.js", "./assets/b.js", "./en.js"]);
    expect(run({ "satd.project": "a", "satd.tabs": { tabs } })).toEqual(["./assets/a.js", "./assets/b.js", "./en.js"]);
    expect(run({ "satd.project": "b", "satd.tabs": { tabs } }, "en", "#screen=1abc")).toEqual(["./assets/a.js", "./assets/b.js", "./en.js"]);
  });

  it("should have the language the page is marked with, or the nearest one there is", () => {
    expect(run({}, "pt-BR").at(-1)).toBe("./pt.js");
    expect(run({}, "pt-PT").at(-1)).toBe("./pt.js");
    expect(run({}, "nl").at(-1)).toBe("./en.js");
  });

  it("should be nothing where the browser does not say what it keeps", () => {
    expect(run(new Error("No."))).toEqual([]);
  });

  it("should be told before the one script the page runs, which loads the editor itself", () => {
    const { handler } = (preload() as Plugin & { transformIndexHtml: { handler: IndexHtmlTransformHook } }).transformIndexHtml;
    const bundle = Object.fromEntries(Object.entries(CHUNKS).map(([fileName, chunk]) => [fileName, { ...chunk, type: "chunk", fileName }]));
    const scripts = ["page", "libraries", "index"].map(name => `    <script type="module" crossorigin src="./assets/${name}.js"></script>\n`).join("");
    const page = handler.call({} as never, `<head>\n${scripts}</head>`, { path: "/", filename: "index.html", bundle } as never) as string;
    const [before = "", after] = page.split("<script type=\"module\" crossorigin src=\"./assets/page.js\"></script>");

    expect(before).toContain("assets/shown.js");
    expect(before).toContain("\"pt-BR\":\"./assets/texts-pt-BR-ab_d-fgh.js\"");
    expect(Array.from(before.matchAll(/<link rel="modulepreload" crossorigin href="([^"]+)">/g), ([, file]) => file)).toEqual(["./assets/editor-door.js", "./assets/index.js", "./assets/libraries.js"]);
    expect(after).toBe("\n</head>");
    expect(page.match(/<script type="module"/g)).toHaveLength(1);
  });
});
