import type { IndexHtmlTransformHook, Plugin } from "vite";

import type { TChunks } from "./preload.ts";

import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { FIRST_FILES, listNeeded, preload, SHOWN_FILES, writePreload } from "./preload.ts";



/**
 * @description
 * A build in which the setup and the properties have a file in common, and a file each that the editor starts with as well
 */
const CHUNKS: TChunks = {
  "assets/index.js": { imports: ["assets/libraries.js"], moduleIds: ["/satd/apps/editor/src/main.tsx"] },
  "assets/libraries.js": { imports: [], moduleIds: ["/satd/node_modules/react/index.js"] },
  "assets/Setup.js": { imports: ["assets/libraries.js", "assets/Dot.js"], moduleIds: [`/satd/apps/editor/src/${FIRST_FILES[0]}`] },
  "assets/Dot.js": { imports: ["assets/index.js", "assets/Setup.js"], moduleIds: ["/satd/apps/editor/src/components/Dot.tsx"] },
  "assets/shown.js": { imports: ["assets/Dot.js"], moduleIds: SHOWN_FILES.map(file => `/satd/apps/editor/src/${file}`) },
};

/**
 * @description
 * Run the script of the page in a browser
 *
 * @param kept - What the browser kept something under, or an error for one that does not say
 * @returns The files the page asks for ahead
 */
function run(kept: Error | ReadonlyArray<string>): Array<unknown> {
  const [, script = ""] = /<script>([\s\S]*?)<\/script>/.exec(writePreload(["assets/a.js", "assets/b.js"], ["assets/c.js"])) ?? [];
  const links: Array<Record<string, unknown>> = [];
  const page = { createElement: () => ({}), head: { append: (link: Record<string, unknown>) => void links.push(link) } };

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

    return Object.fromEntries(kept.map(key => [key, "true"]));
  };

  // The script is run as the page runs it: as text of its own, with nothing of the editor within its reach.
  // eslint-disable-next-line no-new-func
  new Function("window", "document", `with (window) {${script}}`)(Object.defineProperty({}, "localStorage", { get: read }), page);

  expect(links.every(link => link.rel === "modulepreload" && link.crossOrigin === "")).toBe(true);

  return links.map(link => link.href);
}

describe("what the page asks for along with the editor", () => {
  it("should be made of files there are", () => {
    expect([...SHOWN_FILES, ...FIRST_FILES].filter(file => !existsSync(join(import.meta.dirname, "../src", file)))).toEqual([]);
  });

  it("should be each file of a part once, and none the editor starts with", () => {
    expect(listNeeded(FIRST_FILES, CHUNKS, "assets/index.js")).toEqual(["assets/Setup.js", "assets/Dot.js"]);
    expect(listNeeded(SHOWN_FILES, CHUNKS, "assets/index.js")).toEqual(["assets/shown.js", "assets/Dot.js", "assets/Setup.js"]);
  });

  it("should stop a build that has no file for a part", () => {
    expect(() => listNeeded(["core/gone.ts"], CHUNKS, "assets/index.js")).toThrow("core/gone.ts");
  });

  it("should go by whether the editor was in the browser before", () => {
    expect(run([])).toEqual(["./assets/c.js"]);
    expect(run(["other"])).toEqual(["./assets/c.js"]);
    expect(run(["other", "satd.settings"])).toEqual(["./assets/a.js", "./assets/b.js"]);
  });

  it("should be nothing where the browser does not say what it keeps", () => {
    expect(run(new Error("No."))).toEqual([]);
  });

  it("should be told before the script of the editor in the page of a build", () => {
    const { handler } = (preload() as Plugin & { transformIndexHtml: { handler: IndexHtmlTransformHook } }).transformIndexHtml;
    const bundle = Object.fromEntries(Object.entries(CHUNKS).map(([fileName, chunk]) => [fileName, { ...chunk, type: "chunk", fileName }]));
    const page = handler.call({} as never, "<head>\n    <script type=\"module\" src=\"./assets/index.js\"></script></head>", { path: "/", filename: "index.html", bundle, chunk: bundle["assets/index.js"] } as never) as string;

    expect(page.indexOf("assets/shown.js")).toBeGreaterThan(0);
    expect(page.indexOf("assets/shown.js")).toBeLessThan(page.indexOf("<script type=\"module\""));
    expect(page.match(/<script type="module"/g)).toHaveLength(1);
  });
});
