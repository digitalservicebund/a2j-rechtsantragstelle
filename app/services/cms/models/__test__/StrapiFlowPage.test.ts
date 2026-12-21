import { StrapiFlowPageSchema } from "../StrapiFlowPage";
import { StrapiFormFlowPageSchema } from "../StrapiFormFlowPage";
import { StrapiResultPageSchema } from "../StrapiResultPage";
import { StrapiVorabCheckPageSchema } from "../StrapiVorabCheckPage";

const flow_id = { flowId: "/beratungshilfe/antrag" } as const;
const shared = {
  stepId: "/step",
  pageTitle: "Title",
  locale: "de",
  flow_id,
  domain: "Beratungshilfe",
  themengebiet: "Finanzielle Hilfen und Bezahlen",
  backButtonLabel: null,
};

describe("StrapiFlowPageSchema", () => {
  it("turns a form page into the form flow page shape", () => {
    const page = {
      ...shared,
      pageType: "form",
      resultType: null,
      preHeading: "Pre heading",
      heading: "Heading",
      nextButtonLabel: "Next",
      pre_form: [],
      form: [],
      post_form: [],
    };

    expect(StrapiFlowPageSchema.parse(page)).toEqual(
      StrapiFormFlowPageSchema.parse({ ...page, flow_ids: [flow_id] }),
    );
  });

  it("turns a vorabcheck page into the vorabcheck page shape", () => {
    const page = {
      ...shared,
      pageType: "vorabcheck",
      resultType: null,
      heading: null,
      nextButtonLabel: "Next",
      pre_form: [],
      form: [],
    };

    expect(StrapiFlowPageSchema.parse(page)).toEqual(
      StrapiVorabCheckPageSchema.parse({ ...page, flow_ids: [flow_id] }),
    );
  });

  it("turns a result page into the result page shape", () => {
    const resultHeading = { id: 1, text: "Result", tagName: "h1", size: null };
    const page = {
      ...shared,
      pageType: "result",
      resultType: "success",
      resultHeading,
      hintText: null,
      hintButton: null,
      documents: null,
      nextSteps: null,
      nextLink: null,
      freeZone: [],
    };

    expect(StrapiFlowPageSchema.parse(page)).toEqual(
      StrapiResultPageSchema.parse({
        ...page,
        pageType: "success",
        heading: resultHeading,
        flow_ids: [flow_id],
      }),
    );
  });

  it("rejects an unknown page type", () => {
    expect(
      StrapiFlowPageSchema.safeParse({ ...shared, pageType: "other" }).success,
    ).toBe(false);
  });
});
