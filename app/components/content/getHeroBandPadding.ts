import type { StrapiContentComponent } from "~/services/cms/models/formElements/StrapiContentComponent";

const HERO_BAND_PADDING = "80";

type PaddingOverrides = Record<number, { pt?: string; pb?: string }>;

function getBackground(el: StrapiContentComponent): string {
  return "sectionBackgroundColor" in el && el.sectionBackgroundColor
    ? el.sectionBackgroundColor
    : "white";
}

// The Hero and the sections sharing its background form one band with 80px at its top and bottom
export function getHeroBandPadding(
  sections: StrapiContentComponent[],
): PaddingOverrides {
  const heroIndex = sections.findIndex((el) => el.__component === "page.hero");
  if (heroIndex === -1) return {};

  const heroBackground = getBackground(sections[heroIndex]);
  const sectionsAfterHero = sections.slice(heroIndex + 1);
  const firstOutsideBand = sectionsAfterHero.findIndex(
    (el) => heroBackground === "white" || getBackground(el) !== heroBackground,
  );
  const bandEndIndex =
    heroIndex +
    (firstOutsideBand === -1 ? sectionsAfterHero.length : firstOutsideBand);

  const overrides: PaddingOverrides = {
    [heroIndex]: { pt: HERO_BAND_PADDING },
  };
  overrides[bandEndIndex] = {
    ...overrides[bandEndIndex],
    pb: HERO_BAND_PADDING,
  };
  // Without a background the band's padding is the gap, so a white next section adds nothing
  const nextSection = sections[bandEndIndex + 1];
  if (
    heroBackground === "white" &&
    nextSection &&
    getBackground(nextSection) === "white"
  ) {
    overrides[bandEndIndex + 1] = { pt: "0" };
  }
  return overrides;
}
