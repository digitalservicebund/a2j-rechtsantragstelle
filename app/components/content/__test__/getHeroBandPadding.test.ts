import { getHeroBandPadding } from "~/components/content/getHeroBandPadding";
import type { StrapiContentComponent } from "~/services/cms/models/formElements/StrapiContentComponent";

const section = (
  __component: "page.hero" | "page.box",
  id: number,
  sectionBackgroundColor?: "white" | "grey",
) => ({ __component, id, sectionBackgroundColor }) as StrapiContentComponent;

describe("getHeroBandPadding", () => {
  it("returns no padding without a Hero", () => {
    expect(getHeroBandPadding([section("page.box", 1)])).toEqual({});
  });

  it("puts 80px at the edges of a coloured band", () => {
    const sections = [
      section("page.hero", 1, "grey"),
      section("page.box", 2, "grey"),
      section("page.box", 3, "white"),
    ];

    expect(getHeroBandPadding(sections)).toEqual({
      0: { pt: "80" },
      1: { pb: "80" },
    });
  });

  it("removes the top padding of a white section after a white Hero", () => {
    const sections = [section("page.hero", 1), section("page.box", 2)];

    expect(getHeroBandPadding(sections)).toEqual({
      0: { pt: "80", pb: "80" },
      1: { pt: "0" },
    });
  });

  it("keeps the top padding of a coloured section after a white Hero", () => {
    const sections = [section("page.hero", 1), section("page.box", 2, "grey")];

    expect(getHeroBandPadding(sections)).toEqual({
      0: { pt: "80", pb: "80" },
    });
  });
});
