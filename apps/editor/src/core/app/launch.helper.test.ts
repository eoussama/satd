import { createDocument } from "@satd/model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { createFakeIndexedDb } from "../../test/indexeddb.ts";
import { noteTaken, takeAddress } from "../link/address.helper.ts";
import { createLink } from "../link/pack.helper.ts";
import { keepProject } from "../project/autosave.helper.ts";
import { createProject, serializeProject } from "../project/project.helper.ts";
import { startProject } from "../project/session.helper.ts";
import { closeDatabase } from "../storage/database.helper.ts";
import { watchLaunches } from "./launch.helper.ts";



/**
 * @description
 * A stand-in for the queue a browser hands the launches of the installed editor through:
 * a launch that comes before anything listens waits, as in a browser
 */
class FakeLaunchQueue implements ILaunchQueue {
  /**
   * @description
   * The launches nothing was told of yet
   */
  readonly #waiting: Array<ILaunchParams> = [];

  /**
   * @description
   * What is told of each launch, once something listens
   */
  #consumer: ((launch: ILaunchParams) => void) | undefined;

  /**
   * @description
   * Set what is told of each launch, and tell it of the ones that waited
   *
   * @param consumer - What is told of each launch
   */
  setConsumer(consumer: (launch: ILaunchParams) => void): void {
    this.#consumer = consumer;
    this.#waiting.splice(0).forEach(launch => consumer(launch));
  }

  /**
   * @description
   * Launch the editor, with files or with none
   *
   * @param launch - What the editor is launched with
   */
  launch(launch: ILaunchParams): void {
    if (this.#consumer === undefined) {
      this.#waiting.push(launch);
    }
    else {
      this.#consumer(launch);
    }
  }
}

/**
 * @description
 * Make what a browser gives of a project file the editor is launched with
 *
 * @param name - What the project is called, which its file is named after
 * @returns What stands in for the handle of the file
 */
function projectFile(name: string): FileSystemHandle {
  const text = serializeProject(createProject(createDocument({ name })));

  return { kind: "file", name: `${name}.satd.json`, getFile: async () => new File([text], `${name}.satd.json`) } as unknown as FileSystemHandle;
}

/**
 * @description
 * Read what the document that shows is called
 *
 * @returns The name of the document
 */
function shown(): string {
  return useDocumentStore.getState().history.present.state.name;
}

describe("the files the installed editor is launched with", () => {
  let queue: FakeLaunchQueue;

  beforeEach(() => {
    queue = new FakeLaunchQueue();
    vi.stubGlobal("indexedDB", createFakeIndexedDb().factory);
    vi.stubGlobal("launchQueue", queue);
    startProject("one");
  });

  afterEach(async () => {
    await keepProject();
    closeDatabase();
    vi.unstubAllGlobals();
  });

  it("should open the project of the file the editor was launched with before it showed", async () => {
    queue.launch({ files: [projectFile("Speedometer")] });

    const stop = watchLaunches();

    await vi.waitFor(() => expect(shown()).toBe("Speedometer"));

    expect(useProjectStore.getState().file?.name).toBe("Speedometer.satd.json");

    stop();
  });

  it("should open the project of a file the editor is launched with while it is open", async () => {
    const stop = watchLaunches();

    queue.launch({ files: [projectFile("Menu")] });

    await vi.waitFor(() => expect(shown()).toBe("Menu"));

    stop();
  });

  it("should open the first file of a launch that has several, and add the others to the projects", async () => {
    const stop = watchLaunches();

    queue.launch({ files: [projectFile("First"), projectFile("Second")] });

    await vi.waitFor(() => expect(useProjectStore.getState().projects.map(project => project.name).toSorted()).toEqual(["First", "Second"]));

    expect(shown()).toBe("First");

    stop();
  });

  it("should change nothing for a launch that has no file", async () => {
    const stop = watchLaunches();

    queue.launch({ files: [] });
    queue.launch({});
    await keepProject();

    expect(shown()).toBe("Untitled");
    expect(useProjectStore.getState().id).toBe("one");

    stop();
  });

  it("should open the screen of a link it takes while it is open, and not again the one its own page was opened with", async () => {
    const stop = watchLaunches();
    const link = (name: string): string => createLink(window.location.href, `@name "${name}";\n\na {\n  text: "x";\n}\n`);

    window.history.replaceState(null, "", link("Own"));
    takeAddress();
    queue.launch({ targetURL: link("Own") });
    queue.launch({ targetURL: window.location.href, files: [] });
    queue.launch({ targetURL: link("Bank") });

    await vi.waitFor(() => expect(shown()).toBe("Bank"));

    expect(useProjectStore.getState().projects.map(({ name }) => name)).toEqual(["Bank"]);

    stop();
  });

  it("should not open the link of its last launch again as its window is reloaded, and open it once somebody does", async () => {
    const link = createLink(window.location.href, "@name \"Bank\";\n\na {\n  text: \"x\";\n}\n");

    noteTaken(link);

    // What a window has of its own after a reload is what it keeps for itself.
    vi.resetModules();
    await import("@satd/language/english");

    const { noteTaken: noteAgain, wasJustTaken } = await import("../link/address.helper.ts");

    expect(wasJustTaken(link)).toBe(false);

    vi.spyOn(performance, "getEntriesByType").mockReturnValue([{ type: "reload" } as unknown as PerformanceEntry]);
    vi.spyOn(performance, "now").mockReturnValue(900);

    expect([wasJustTaken(link), wasJustTaken(`${link}a`)]).toEqual([true, false]);

    vi.mocked(performance.now).mockReturnValue(60_000);
    expect(wasJustTaken(link)).toBe(false);

    noteAgain(link);
    expect(wasJustTaken(link)).toBe(true);
    vi.restoreAllMocks();
  });

  it("should open nothing once it is no longer watched", async () => {
    watchLaunches()();
    queue.launch({ files: [projectFile("Menu")] });
    await keepProject();

    expect(shown()).toBe("Untitled");
  });

  it("should do nothing in a browser that hands the page no launch", () => {
    vi.stubGlobal("launchQueue", undefined);

    expect(() => watchLaunches()()).not.toThrow();
  });
});
