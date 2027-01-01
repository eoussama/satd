import { describe, expect, it, vi } from "vitest";



/**
 * @description
 * Import the module anew, with nobody in line yet
 *
 * @returns A promise that settles with the module
 */
async function load(): Promise<typeof import("./work.helper.ts")> {
  vi.resetModules();
  await import("@satd/language/english");

  return import("./work.helper.ts");
}

/**
 * @description
 * Wait for everything that is ready to happen
 *
 * @returns A promise that settles once it has
 */
async function settle(): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 0));
}

describe("taking turns at the worker", () => {
  it("should ask for one thing at a time, and go on until nothing is wanted", async () => {
    const { offerWork, startWork } = await load();
    const wanted = ["a", "b"];
    const asked: Array<string> = [];
    const releases: Array<() => void> = [];

    offerWork(0, () => {
      const name = wanted.shift();

      return name === undefined
        ? null
        : async () => {
          asked.push(name);
          await new Promise<void>(resolve => releases.push(resolve));
        };
    });

    startWork();
    startWork();
    expect(asked).toEqual(["a"]);

    releases.shift()?.();
    await settle();
    expect(asked).toEqual(["a", "b"]);

    releases.shift()?.();
    await settle();
    expect(asked).toEqual(["a", "b"]);
  });

  it("should decide what comes next only when the one before is done, by what matters most then", async () => {
    const { offerWork, startWork } = await load();
    const urgent: Array<string> = [];
    const idle = ["slow", "later"];
    const asked: Array<string> = [];
    const take = (list: Array<string>): (() => Promise<void>) | null => {
      const name = list.shift();

      return name === undefined ? null : async () => void asked.push(name);
    };

    offerWork(1, () => take(idle));
    offerWork(0, () => take(urgent));

    startWork();
    urgent.push("now");
    await settle();

    expect(asked).toEqual(["slow", "now", "later"]);
  });

  it("should go on after a request that failed", async () => {
    const { offerWork, startWork } = await load();
    const works = [async () => Promise.reject(new Error("The worker stopped.")), vi.fn(async () => {})];
    const last = works[1];

    offerWork(0, () => works.shift() ?? null);
    startWork();
    await settle();

    expect(last).toHaveBeenCalledOnce();
  });
});
