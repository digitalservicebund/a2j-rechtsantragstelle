import { GridItem } from "~/components/layout/grid/GridItem";
import { Grid } from "~/components/layout/grid/Grid";
import { FooterExternalLinks } from "./FooterExternalLinks";
import { FooterDeletePersonalData } from "./FooterDeletePersonalData";
import { FooterInternalLinks } from "./FooterInternalLinks";
import { GridSection } from "~/components/layout/grid/GridSection";
import BMJVLogo from "~/assets/BMJV_Logo.svg?raw";
import HIDLogoUrl from "~/assets/HID_Logo.svg";
import { translations } from "~/services/translations/translations";
import classNames from "classnames";
import { isFlowIdInPathname } from "~/util/url";
import { useLocation } from "react-router";
import Image from "~/components/common/Image";

type FooterProps = Readonly<{
  showDeletionBanner?: boolean;
}>;

export const logoAltText = "Logo des BMJVs";
export const hidLogoAltText =
  "Hier investiert Deutschland: Finanziert aus Mitteln des Sondervermögens „Infrastruktur und Klimaneutralität“ des Bundes.";

export default function Footer({ showDeletionBanner = false }: FooterProps) {
  const { pathname } = useLocation();
  return (
    <GridSection
      className={classNames("border-t border-t-[#DFE1EA]", {
        "mb-80 lg:mb-0": isFlowIdInPathname(pathname),
      })}
    >
      <Grid className="pt-kern-space-x-large flex flex-col gap-y-32 pl-0! pr-0! print:pb-0">
        <GridItem
          row={1}
          ariaLabel={translations.footer.internalLinks.de}
          className="grid grid-cols-subgrid px-kern-space-small"
        >
          <div className="col-start-1 col-span-12 lg:col-span-6 p-kern-space-default! gap-kern-space-small">
            <h2 className="kern-title">
              {translations.footer.justizServices.de}
            </h2>
            <p className="kern-body kern-body--muted text-kern-medium-static">
              {translations.footer.onlineDienste.de}
            </p>
          </div>
          <FooterInternalLinks />
        </GridItem>
        <GridItem
          row={2}
          className="grid grid-cols-subgrid px-kern-space-small"
        >
          <div className="forced-colors:bg-black col-start-1 col-span-12 lg:col-span-6 p-kern-space-default! flex flex-wrap items-center gap-48">
            <Image
              svgString={BMJVLogo}
              url=""
              width={180}
              height={105}
              alternativeText={logoAltText}
              bmjvLogo
            />
            {/* Loaded by URL: inlining would leak the SVG's generic .cls-* styles into the page */}
            <Image
              url={HIDLogoUrl}
              width={214}
              height={104}
              alternativeText={hidLogoAltText}
            />
          </div>
          <FooterExternalLinks />
        </GridItem>
      </Grid>
      {showDeletionBanner && <FooterDeletePersonalData />}
    </GridSection>
  );
}
