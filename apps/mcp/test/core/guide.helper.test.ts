import { PIECE_SETTINGS } from "@satd/model";
import { describe, expect, it } from "vitest";
import { buildGuide } from "../../src/core/guide.helper.ts";
import { parseScreen } from "../../src/core/screen.helper.ts";
import { TOOLS } from "../../src/tools/index.ts";



const GUIDE = buildGuide();

describe("buildGuide", () => {
  it("should be the guide for AI chats with what is for an AI with tools at its beginning and its end", () => {
    expect(GUIDE).toMatch(/^# Writing TextDraw screens as text\n\nYou design /);
    expect(GUIDE).toContain("\n## The screen\n");
    expect(GUIDE).toContain("\n## Two whole screens\n");
    expect(GUIDE).toMatch(/\n## How to work\n[\s\S]+\n$/);
    expect(GUIDE).not.toMatch(/pastes your answer|When you answer|one code block/);
  });

  it("should name no tool there is not", () => {
    const names = new Set(TOOLS.map(({ name }) => name));
    const said = [...GUIDE.slice(GUIDE.indexOf("## How to work")).matchAll(/`([a-z]+(?:_[a-z]+)+)`/g)].map(([, name]) => name ?? "").filter(name => !name.startsWith("piece"));

    expect(said.length).toBeGreaterThan(5);
    expect(said.filter(name => !names.has(name))).toEqual([]);
  });

  it("should have every kind of what comes ready-made with each of its settings", () => {
    for (const [kind, settings] of Object.entries(PIECE_SETTINGS)) {
      const row = GUIDE.split("\n").find(line => line.startsWith(`| \`${kind}\``));

      expect([kind, settings.filter(({ key }) => row?.includes(`"${key}"`) !== true).map(({ key }) => key)]).toEqual([kind, []]);
    }
  });

  it("should have no example that is wrong", () => {
    const examples = [...GUIDE.matchAll(/```text\n([\s\S]+?)```/g)].map(([, text]) => text ?? "");

    expect(examples.length).toBeGreaterThan(4);
    expect(examples.map(text => parseScreen(text).problems)).toEqual(examples.map(() => []));
  });
});
