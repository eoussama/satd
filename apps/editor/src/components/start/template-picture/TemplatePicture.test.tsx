import { TEMPLATES } from "@satd/template";
import { fireEvent, render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import TemplatePicture from "./TemplatePicture.tsx";



const [LOGIN] = TEMPLATES;

describe("the picture of a template", () => {
  it("should be the one that comes with the editor, over the picture of San Andreas it is for", () => {
    const { container } = render(<TemplatePicture template={LOGIN!} color={LOGIN!.colors[0]} label="Login" />);

    expect(container.querySelector("img")?.getAttribute("src")).toBe("./templates/login-1.webp");
    expect(container.querySelector("img")?.alt).toBe("Login");
    expect((container.firstElementChild as HTMLElement).style.backgroundImage).toContain("san-fierro");
  });

  it("should be drawn in its place where it cannot be had", () => {
    const { container } = render(<TemplatePicture template={LOGIN!} color={LOGIN!.colors[0]} label="Login" />);

    fireEvent.error(container.querySelector("img")!);

    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("canvas")).not.toBeNull();
  });
});
