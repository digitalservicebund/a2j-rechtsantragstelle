import classNames from "classnames";
import { SECTION_BACKGROUND_COLORS } from "~/components";
import SummaryOverviewSection from "~/components/content/summaryOverview/SummaryOverviewSection";
import { GridSection } from "~/components/layout/grid/GridSection";
import type { StrapiContentComponent } from "~/services/cms/models/formElements/StrapiContentComponent";
import { Grid } from "../layout/grid/Grid";
import List from "./list/List";
import Video from "./video/Video";
import { Details } from "./Details";
import Box from "../content/Box";
import Heading from "../common/Heading";
import RichText from "../common/RichText";
import UserFeedback from "./userFeedback";
import Hero from "./Hero";
import TableOfContents from "../content/TableOfContents";
import { InlineNotice } from "../content/InlineNotice";
import { EmailCapture } from "./emailCapture/EmailCapture";
import Table from "./Table";
import { Badge } from "./Badge";
import { type IconName } from "../common/utils";
import { getHeroBandPadding } from "./getHeroBandPadding";

function getContentBackgroundColor(el: StrapiContentComponent): string {
  if ("contentBackgroundColor" in el) {
    return SECTION_BACKGROUND_COLORS[
      el.contentBackgroundColor as keyof typeof SECTION_BACKGROUND_COLORS
    ];
  }
  return "";
}

export function getSectionBackgroundColor(el: StrapiContentComponent): string {
  if ("sectionBackgroundColor" in el) {
    return SECTION_BACKGROUND_COLORS[
      el.sectionBackgroundColor as keyof typeof SECTION_BACKGROUND_COLORS
    ];
  }
  return "";
}

function getPaddingTop(el: StrapiContentComponent): string {
  if ("paddingTop" in el && el.paddingTop) {
    return el.paddingTop;
  }
  return "default";
}

function getPaddingBottom(el: StrapiContentComponent): string {
  if ("paddingBottom" in el && el.paddingBottom) {
    return el.paddingBottom;
  }
  return "default";
}

// Map temporarily Strapi look values to Kern look values
export function mapLookValue(
  look: string,
): "success" | "warning" | "info" | "danger" {
  const lookMap: Record<string, "success" | "warning" | "info" | "danger"> = {
    error: "danger",
    success: "success",
    warning: "warning",
    tips: "info",
  };
  return lookMap[look] || "info";
}

function cmsToReact(
  componentProps: StrapiContentComponent,
  opts: { inFlow: boolean },
) {
  switch (componentProps.__component) {
    case "basic.heading":
      return <Heading managedByParent {...componentProps} />;
    case "basic.paragraph":
      return <RichText {...componentProps} />;
    case "page.hero":
      return <Hero {...componentProps} />;
    case "page.box":
      return (
        <Box
          {...componentProps}
          items={componentProps.items?.map((item) => ({
            ...item,
            inlineNotices: item.inlineNotices?.map((notice) => ({
              ...notice,
              look: mapLookValue(notice.look),
            })),
          }))}
          wrap={opts.inFlow}
          hasContentBackgroundColor={
            componentProps.contentBackgroundColor !== undefined &&
            componentProps.contentBackgroundColor !== "white"
          }
        />
      );
    case "page.details-summary":
      return <Details {...componentProps} />;
    case "page.video":
      return <Video {...componentProps} />;
    case "page.list":
      return <List {...componentProps} wrap={opts?.inFlow} />;
    case "page.table-of-contents":
      return <TableOfContents {...componentProps} />;
    case "page.user-feedback":
      return <UserFeedback {...componentProps} />;
    case "page.summary-overview-section":
      return <SummaryOverviewSection {...componentProps} />;
    case "page.inline-notice":
      return (
        <InlineNotice
          {...componentProps}
          look={mapLookValue(componentProps.look)}
          wrap={opts.inFlow}
        />
      );
    case "page.email-capture": {
      const { successBanner, errorBanner, ...rest } = componentProps;

      return (
        <EmailCapture
          {...rest}
          successBanner={{
            ...successBanner,
            look: mapLookValue(successBanner.look),
          }}
          errorBanner={{
            ...errorBanner,
            look: mapLookValue(errorBanner.look),
          }}
        />
      );
    }
    case "page.heading":
      return (
        <Heading
          {...componentProps.heading}
          elementId={componentProps.identifier}
        />
      );
    case "page.table":
      return <Table {...componentProps} />;
    case "page.badge":
      return (
        <Badge
          variant={componentProps.variant}
          icon={componentProps.variant as IconName}
          className="py-kern-space-small! px-kern-space-default! border-2! w-full"
        >
          {componentProps.content}
        </Badge>
      );
    default:
      return <></>;
  }
}

type PageContentProps = {
  readonly content: StrapiContentComponent[];
  readonly className?: string;
  readonly managedByParent?: boolean;
  readonly isHubPage?: boolean;
};

const DEFAULT_EMPTY_CONTENT: StrapiContentComponent[] = [];

function ContentComponents({
  content = DEFAULT_EMPTY_CONTENT,
  managedByParent,
  className,
  isHubPage,
}: PageContentProps) {
  if (content.length === 0) return [];

  const sections = content.filter(
    (el) => el.__component !== "page.array-summary",
  );
  const heroBandPadding = getHeroBandPadding(sections);

  const nodes = sections.map((el, contentIndex) => {
    if (managedByParent) {
      return (
        <div
          key={`${el.__component}_${el.id}`}
          className={classNames(className, {
            "md:px-kern-space-x-large px-kern-space-large hub-card":
              el.__component === "page.box" &&
              el.contentBackgroundColor !== "white" &&
              isHubPage,
            "hub-card-not-first":
              el.__component === "page.box" &&
              el.contentBackgroundColor !== "white" &&
              isHubPage &&
              contentIndex > 0,
            [getContentBackgroundColor(el)]: isHubPage,
          })}
        >
          {cmsToReact(el, { inFlow: true })}
        </div>
      );
    }

    return (
      <GridSection
        pt={heroBandPadding[contentIndex]?.pt ?? getPaddingTop(el)}
        pb={heroBandPadding[contentIndex]?.pb ?? getPaddingBottom(el)}
        key={`${el.__component}_${el.id}`}
        className={classNames("content-section", getSectionBackgroundColor(el))}
      >
        <Grid
          background={{
            mdColumn: { start: 1, span: 8 },
            lgColumn: { start: 2, span: 10 },
            xlColumn: { start: 2, span: 10 },
            className: classNames(getContentBackgroundColor(el), "rounded-lg"),
          }}
        >
          {cmsToReact(el, { inFlow: false })}
        </Grid>
      </GridSection>
    );
  });

  return nodes;
}
export default ContentComponents;
