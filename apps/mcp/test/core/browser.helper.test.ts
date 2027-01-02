import { chmod, mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { platform, tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openInBrowser } from "../../src/core/browser.helper.ts";



/**
 * @description
 * Write a program that is called what opens links on Linux
 *
 * @param folder - The folder it goes into
 * @param script - What it does
 * @returns A promise that settles once it is there
 */
async function writeOpener(folder: string, script: string): Promise<void> {
  await mkdir(folder, { recursive: true });
  await writeFile(join(folder, "xdg-open"), `#!/bin/sh\n${script}\n`);
  await chmod(join(folder, "xdg-open"), 0o755);
}

/**
 * @description
 * Have something else open links on this computer
 *
 * @param script - What it does
 * @returns A promise that settles once it does
 */
async function standIn(script: string): Promise<void> {
  const folder = await mkdtemp(join(tmpdir(), "satd-test-"));

  await writeOpener(folder, script);
  vi.stubEnv("PATH", `${folder}:${process.env.PATH ?? ""}`);
}

describe.runIf(platform() === "linux")("openInBrowser", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should tell whether the system opened it", async () => {
    await standIn("test \"$1\" = https://satd.ouss.es/#screen=1a");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(true);

    await standIn("exit 3");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(false);

    vi.stubEnv("PATH", "/nowhere");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(false);
  });

  it("should run nothing that lies in a project, though npx has its packages before all else", async () => {
    await standIn("exit 0");

    const project = join(await mkdtemp(join(tmpdir(), "satd-test-")), "node_modules/.bin");

    await writeOpener(project, "exit 3");
    vi.stubEnv("PATH", `${project}:.:${process.env.PATH ?? ""}`);

    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(true);
  });

  it("should not wait for the browser to be closed where the system runs it itself", async () => {
    await standIn("sleep 5");

    const begun = performance.now();

    await expect(openInBrowser("https://satd.ouss.es/#screen=1a", 200)).resolves.toBe(true);
    expect(performance.now() - begun).toBeLessThan(3000);
  });
});
